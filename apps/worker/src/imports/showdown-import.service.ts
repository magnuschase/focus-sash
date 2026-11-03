import { Inject, Injectable } from '@nestjs/common';
import { ROUTING_KEY, type ImportJobError, type ImportProgressEvent } from '@focus-sash/contracts';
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
import { ImportsRepository, type ImportJobRecord, type ReplayRecord } from './imports.repository';
import { SHOWDOWN_SOURCE } from './imports.tokens';
import type { ReplayResult } from './ReplayResult.type';
import { runWithConcurrency } from './runWithConcurrency';
import type { IShowdownSource } from './ShowdownSource.interface';
import { toImportedGame } from './toImportedGame';

/** Replays downloaded at the same time. */
const CONCURRENCY = 4;
/** Pending replays read from the database at a time. */
const BATCH_SIZE = 100;
/** A username import takes at most this many of the newest replays. */
export const MAX_USER_REPLAYS = 200;
/** Bump when the replay parser changes, so cached replays can be parsed again. */
export const PARSER_VERSION = 1;

type Outcome =
	| { kind: 'skipped' }
	| { kind: 'failed'; error: ImportJobError }
	| { kind: 'game'; replayId: string; formatId: string; game: IImportedGame };

interface IImportContext {
	names: string[];
	formatByShowdownId: Map<string, string>;
}

class ImportFailure extends Error {
	constructor(
		readonly code: string,
		message: string
	) {
		super(message);
	}
}

const toImportError = (error: unknown): ImportJobError => {
	if (error instanceof ImportFailure) {
		return { code: error.code, message: error.message };
	}
	if (error instanceof HttpError && error.status === 404) {
		return {
			code: 'REPLAY_NOT_FOUND',
			message: 'Replay not found. Private replays need the full link, including the password.',
		};
	}
	if (error instanceof HttpError) {
		return {
			code: 'SHOWDOWN_UNAVAILABLE',
			message: `Pokémon Showdown answered with HTTP ${error.status}`,
		};
	}
	return { code: 'IMPORT_ERROR', message: 'The replay could not be imported' };
};

/**
 * Runs a Showdown import job: a username import first stores the replays its search finds, then
 * every pending replay row is downloaded (replays are cached for every user), parsed and filed as a
 * game of a match. Each replay's outcome is saved on its row and announced on `import.progress`.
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

		try {
			const formats = await this.importsRepository.findFormats();
			const formatByShowdownId = new Map(
				formats.flatMap((format) =>
					format.showdownIds.map((showdownId): [string, string] => [showdownId, format.id])
				)
			);
			const names = await this.importsRepository.findShowdownNames(job.userId);
			const { payload } = job;
			if (payload) {
				names.push(payload.username);
				if (!(await this.importsRepository.hasReplays(job.id))) {
					const showdownIds =
						formats.find((format) => format.id === payload.formatId)?.showdownIds ?? [];
					const refs = await this.searchReplays(payload.username, showdownIds);
					await this.importsRepository.addReplays(job.id, refs.map(replayUrl));
					await this.publishProgress(job);
				}
			}

			await this.importPending(job, { names, formatByShowdownId });

			const counts = await this.importsRepository.findJob(job.id);
			const nothingImported = !counts || counts.imported + counts.skipped === 0;
			const status = counts && counts.total > 0 && nothingImported ? 'FAILED' : 'SUCCEEDED';
			await this.importsRepository.finishJob(job.id, status, this.clock.now());
		} catch (error) {
			this.logger.error({ err: error, jobId }, 'Import job failed');
			await this.importsRepository.finishJob(job.id, 'FAILED', this.clock.now(), {
				code: 'IMPORT_FAILED',
				message:
					error instanceof HttpError
						? `Pokémon Showdown answered with HTTP ${error.status}`
						: 'The import stopped unexpectedly',
			});
		}
		await this.publishProgress(job);
	}

	/** Imports the job's pending replays batch by batch, in the order they were pasted or found. */
	private async importPending(job: ImportJobRecord, context: IImportContext) {
		// Writes go one at a time, so games of one Bo3 set always find each other's match.
		const serially = createSerialQueue();
		let afterPosition = 0;
		let batch: Array<{ position: number; url: string }>;
		do {
			// eslint-disable-next-line no-await-in-loop -- batches run one after another
			batch = await this.importsRepository.findPendingReplays(job.id, afterPosition, BATCH_SIZE);
			afterPosition = batch.at(-1)?.position ?? afterPosition;
			// eslint-disable-next-line no-await-in-loop -- batches run one after another
			await runWithConcurrency(batch, CONCURRENCY, async ({ position, url }) => {
				const ref = parseReplayUrl(url);
				const outcome: Outcome = ref
					? await this.prepare(job.userId, ref, context).catch((error: unknown): Outcome => ({
							kind: 'failed',
							error: toImportError(error),
						}))
					: {
							kind: 'failed',
							error: { code: 'INVALID_LINK', message: 'Not a Pokémon Showdown replay link' },
						};
				await serially(async () => {
					const result = await this.save(job, url, outcome);
					await this.importsRepository.recordReplay(job.id, position, result, this.clock.now());
					await this.publishProgress(job);
				});
			});
		} while (batch.length === BATCH_SIZE);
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
		{ names, formatByShowdownId }: IImportContext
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

	private async save(job: ImportJobRecord, url: string, outcome: Outcome): Promise<ReplayResult> {
		if (outcome.kind === 'skipped') {
			return { status: 'SKIPPED' };
		}
		if (outcome.kind === 'failed') {
			return { status: 'FAILED', error: outcome.error };
		}
		try {
			await this.importsRepository.saveGame({
				userId: job.userId,
				teamId: job.teamId,
				formatId: outcome.formatId,
				replayId: outcome.replayId,
				game: outcome.game,
			});
			return { status: 'IMPORTED' };
		} catch (error) {
			this.logger.warn({ err: error, url }, 'Could not save an imported game');
			return { status: 'FAILED', error: toImportError(error) };
		}
	}

	private async publishProgress(job: ImportJobRecord) {
		const event: ImportProgressEvent = { jobId: job.id, userId: job.userId };
		try {
			await this.events.publish(ROUTING_KEY.ImportProgress, event);
		} catch (error) {
			// Progress is saved in the database either way; the browser can still poll it.
			this.logger.warn({ err: error, jobId: job.id }, 'Could not publish import progress');
		}
	}
}
