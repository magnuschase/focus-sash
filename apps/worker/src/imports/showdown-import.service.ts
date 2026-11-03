import { Inject, Injectable } from '@nestjs/common';
import { ROUTING_KEY, type ImportProgressEvent } from '@focus-sash/contracts';
import type { IImportJobError } from '@focus-sash/db';
import {
	findBestOfSetId,
	HttpError,
	parseReplayUrl,
	replayUrl,
	type IReplayRef,
} from '@focus-sash/integrations';
import { parseReplay } from '@focus-sash/pasrs';
import { InjectPinoLogger, PinoLogger } from 'nestjs-pino';
import type { IClock } from '../clock/Clock.interface';
import { CLOCK } from '../clock/clock.provider';
import type { IEventPublisher } from '../messaging/EventPublisher.interface';
import { EVENT_PUBLISHER } from '../messaging/messaging.tokens';
import { createSerialQueue } from './createSerialQueue';
import type { IImportedGame } from './ImportedGame.interface';
import type { IImportProgress } from './ImportProgress.interface';
import { ImportsRepository, type ImportJobRecord, type ReplayRecord } from './imports.repository';
import { SHOWDOWN_SOURCE } from './imports.tokens';
import { runWithConcurrency } from './runWithConcurrency';
import type { IShowdownSource } from './ShowdownSource.interface';
import { toImportedGame } from './toImportedGame';

/** Replays downloaded at the same time. */
const CONCURRENCY = 4;
/** A username import takes at most this many of the newest replays. */
export const MAX_USER_REPLAYS = 200;
/** Bump when the replay parser changes, so cached replays can be parsed again. */
export const PARSER_VERSION = 1;

type Outcome =
	| { kind: 'skipped' }
	| { kind: 'failed'; error: IImportJobError }
	| { kind: 'game'; replayId: string; formatId: string; game: IImportedGame };

class ImportFailure extends Error {
	constructor(
		readonly code: string,
		message: string
	) {
		super(message);
	}
}

const toImportError = (target: string, error: unknown): IImportJobError => {
	if (error instanceof ImportFailure) {
		return { target, code: error.code, message: error.message };
	}
	if (error instanceof HttpError && error.status === 404) {
		return {
			target,
			code: 'REPLAY_NOT_FOUND',
			message: 'Replay not found. Private replays need the full link, including the password.',
		};
	}
	if (error instanceof HttpError) {
		return {
			target,
			code: 'SHOWDOWN_UNAVAILABLE',
			message: `Pokémon Showdown answered with HTTP ${error.status}`,
		};
	}
	return { target, code: 'IMPORT_ERROR', message: 'The replay could not be imported' };
};

/**
 * Runs a Showdown import job: collects the replays (pasted links or a username search), downloads
 * them (replays are cached for every user), parses them and files each as a game of a match.
 * Progress is saved after every replay and announced on `import.progress`.
 */
@Injectable()
export class ShowdownImportService {
	constructor(
		private readonly importsRepository: ImportsRepository,
		@Inject(SHOWDOWN_SOURCE) private readonly showdown: IShowdownSource,
		@Inject(EVENT_PUBLISHER) private readonly events: IEventPublisher,
		@Inject(CLOCK) private readonly clock: IClock,
		@InjectPinoLogger('ShowdownImportService') private readonly logger: PinoLogger
	) {}

	async run(jobId: string) {
		const job = await this.importsRepository.claimJob(jobId, this.clock.now());
		if (!job) {
			this.logger.info({ jobId }, 'Import job is no longer queued, skipping it');
			return;
		}
		const progress: IImportProgress = {
			total: 0,
			processed: 0,
			imported: 0,
			skipped: 0,
			errors: [],
		};

		try {
			const formats = await this.importsRepository.findFormats();
			const formatByShowdownId = new Map(
				formats.flatMap((format) =>
					format.showdownIds.map((showdownId): [string, string] => [showdownId, format.id])
				)
			);
			const names = await this.importsRepository.findShowdownNames(job.userId);
			const { payload } = job;
			let refs: IReplayRef[];
			if ('urls' in payload) {
				refs = payload.urls.flatMap((url) => parseReplayUrl(url) ?? []);
			} else {
				names.push(payload.username);
				const showdownIds =
					formats.find((format) => format.id === payload.formatId)?.showdownIds ?? [];
				refs = await this.searchReplays(payload.username, showdownIds);
			}
			progress.total = refs.length;
			await this.report(job, progress);

			const serially = createSerialQueue();
			await runWithConcurrency(refs, CONCURRENCY, async (ref) => {
				const outcome = await this.prepare(job.userId, ref, names, formatByShowdownId).catch(
					(error: unknown): Outcome => ({
						kind: 'failed',
						error: toImportError(replayUrl(ref), error),
					})
				);
				// Writes go one at a time, so games of one Bo3 set always find each other's match.
				await serially(async () => {
					const result = await this.save(job, ref, outcome);
					if (result === 'imported') {
						progress.imported += 1;
					} else if (result === 'skipped') {
						progress.skipped += 1;
					} else {
						progress.errors.push(result);
					}
					progress.processed += 1;
					await this.report(job, progress);
				});
			});

			const nothingImported = progress.imported + progress.skipped === 0;
			const status = progress.total > 0 && nothingImported ? 'FAILED' : 'SUCCEEDED';
			await this.importsRepository.finishJob(job.id, status, this.clock.now(), progress);
		} catch (error) {
			this.logger.error({ err: error, jobId }, 'Import job failed');
			progress.errors.push({
				target: 'import',
				code: 'IMPORT_FAILED',
				message:
					error instanceof HttpError
						? `Pokémon Showdown answered with HTTP ${error.status}`
						: 'The import stopped unexpectedly',
			});
			await this.importsRepository.finishJob(job.id, 'FAILED', this.clock.now(), progress);
		}
		await this.publishProgress(job);
	}

	/** Newest public replays of `username` across the format's ladders, up to MAX_USER_REPLAYS. */
	private async searchReplays(username: string, showdownIds: string[]): Promise<IReplayRef[]> {
		const found: Array<{ id: string; uploadtime: number }> = [];
		for (const formatId of showdownIds) {
			let before: number | undefined;
			let collected = 0;
			do {
				// eslint-disable-next-line no-await-in-loop -- pages depend on the previous page
				const page = await this.showdown.searchReplays({ username, formatId, before });
				found.push(...page.replays);
				collected += page.replays.length;
				before = page.nextBefore ?? undefined;
			} while (before !== undefined && collected < MAX_USER_REPLAYS);
		}
		return found
			.sort((a, b) => b.uploadtime - a.uploadtime)
			.slice(0, MAX_USER_REPLAYS)
			.map(({ id }) => ({ id, password: null }));
	}

	/** Downloads (or reuses) and parses one replay; no database writes besides the replay cache. */
	private async prepare(
		userId: string,
		ref: IReplayRef,
		names: string[],
		formatByShowdownId: Map<string, string>
	): Promise<Outcome> {
		if (await this.importsRepository.isReplayImported(userId, ref.id)) {
			return { kind: 'skipped' };
		}
		const replay = await this.loadReplay(ref);
		const formatId = formatByShowdownId.get(replay.formatId);
		if (!formatId) {
			throw new ImportFailure(
				'UNSUPPORTED_FORMAT',
				`${replay.raw.format} is not a supported format`
			);
		}
		const game = toImportedGame(replay.raw, replay.log, names);
		if (!game) {
			throw new ImportFailure(
				'NOT_YOUR_REPLAY',
				`None of your Showdown names played in this replay (${replay.players.join(' vs ')})`
			);
		}
		return { kind: 'game', replayId: replay.id, formatId, game };
	}

	private async loadReplay(ref: IReplayRef): Promise<ReplayRecord> {
		const cached = await this.importsRepository.findReplay(ref.id);
		if (cached) {
			// A private replay is only served to someone who has its password.
			if (cached.password && cached.password !== ref.password) {
				throw new HttpError(replayUrl(ref), 404);
			}
			return cached;
		}
		const replay = await this.showdown.fetchReplay(ref);
		const record: ReplayRecord = {
			id: ref.id,
			formatId: replay.formatid,
			players: replay.players,
			uploadedAt: new Date(replay.uploadtime * 1000),
			rating: replay.rating ?? null,
			password: ref.password ?? replay.password ?? null,
			log: replay.log,
			raw: parseReplay(replay, replayUrl(ref)),
			bestOfSetId: findBestOfSetId(replay.log),
			parserVersion: PARSER_VERSION,
			createdAt: this.clock.now(),
		};
		await this.importsRepository.saveReplay(record);
		return record;
	}

	private async save(
		job: ImportJobRecord,
		ref: IReplayRef,
		outcome: Outcome
	): Promise<'imported' | 'skipped' | IImportJobError> {
		if (outcome.kind === 'skipped') {
			return 'skipped';
		}
		if (outcome.kind === 'failed') {
			return outcome.error;
		}
		try {
			await this.importsRepository.saveGame({
				userId: job.userId,
				teamId: job.teamId,
				formatId: outcome.formatId,
				replayId: outcome.replayId,
				game: outcome.game,
			});
			return 'imported';
		} catch (error) {
			this.logger.warn({ err: error, replayId: ref.id }, 'Could not save an imported game');
			return toImportError(replayUrl(ref), error);
		}
	}

	private async report(job: ImportJobRecord, progress: IImportProgress) {
		await this.importsRepository.saveProgress(job.id, progress);
		await this.publishProgress(job);
	}

	private async publishProgress(job: ImportJobRecord) {
		const event: ImportProgressEvent = { jobId: job.id, userId: job.userId };
		try {
			await this.events.publish(ROUTING_KEY.ImportProgress, event);
		} catch (error) {
			// Progress is saved in the job row either way; the browser can still poll it.
			this.logger.warn({ err: error, jobId: job.id }, 'Could not publish import progress');
		}
	}
}
