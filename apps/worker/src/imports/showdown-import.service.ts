import { Inject, Injectable } from '@nestjs/common';
import { ROUTING_KEY, type ImportJobError, type ImportProgressEvent } from '@focus-sash/contracts';
import {
	findBestOfSetId,
	findTeamForSix,
	HttpError,
	parseReplayUrl,
	replayUrl,
	type BaseSpeciesLookup,
	type IReplayRef,
	type ITeamCandidate,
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
import { nameReturningMegas } from './nameReturningMegas';
import { notesForReplay } from './notesForReplay';

/** Replays downloaded at the same time. */
const CONCURRENCY = 4;
/** Pending replays read from the database at a time. */
const BATCH_SIZE = 100;
/** How often a running job proves its worker is alive (see ImportQueueJob's stall timeout). */
export const HEARTBEAT_MS = 20_000;
/** Bump when parsing changes: replays cached with an older version are parsed again when imported. */
export const PARSER_VERSION = 2;

type Outcome =
	| { kind: 'skipped' }
	| { kind: 'failed'; error: ImportJobError }
	| { kind: 'game'; replayId: string; formatId: string; teamId: string; game: IImportedGame };

const toRaw = (replay: Parameters<typeof parseReplay>[0], url: string) =>
	parseReplay({ ...replay, log: nameReturningMegas(replay.log) }, url);

interface IImportContext {
	names: string[];
	formatByShowdownId: Map<string, string>;
	/** Set when the job files every game under one team; otherwise each replay's team is matched. */
	teamId: string | null;
	teams: ITeamCandidate[];
	baseOf: BaseSpeciesLookup;
}

/** Thrown inside a run that lost its job to another worker; the run stops without finishing it. */
class JobTakenOver extends Error {}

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
 * Runs a claimed Showdown import job: a username import first stores the replays its search finds,
 * then every pending replay row is downloaded (replays are cached for every user), parsed and filed
 * as a game of a match. Each replay's outcome is saved on its row and announced on `import.progress`.
 * A resumed job continues with the replays still pending.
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

	async run(job: ImportJobRecord) {
		const lease = this.keepAlive(job);
		try {
			const formats = await this.importsRepository.findFormats();
			const formatByShowdownId = new Map(
				formats.flatMap((format) =>
					format.showdownIds.map((showdownId): [string, string] => [showdownId, format.id])
				)
			);
			const [names, teams, baseSpecies] = await Promise.all([
				this.importsRepository.findShowdownNames(job.userId),
				job.teamId ? Promise.resolve([]) : this.importsRepository.findTeamCandidates(job.userId),
				job.teamId
					? Promise.resolve(new Map<string, string>())
					: this.importsRepository.findBaseSpecies(),
			]);
			const { payload } = job;
			if (payload && 'username' in payload) {
				names.push(payload.username);
				if (!(await this.importsRepository.hasReplays(job.id))) {
					const showdownIds =
						formats.find((format) => format.id === payload.formatId)?.showdownIds ?? [];
					const refs = await this.searchReplays(payload.username, showdownIds);
					lease.assertOwned();
					await this.importsRepository.addReplays(job.id, refs.map(replayUrl));
					await this.publishProgress(job);
				}
			}

			await this.importPending(
				job,
				{
					names,
					formatByShowdownId,
					teamId: job.teamId,
					teams,
					baseOf: (speciesId) => baseSpecies.get(speciesId) ?? speciesId,
				},
				lease.assertOwned
			);

			const counts = await this.importsRepository.findJob(job.id);
			const nothingImported = !counts || counts.imported + counts.skipped === 0;
			const status = counts && counts.total > 0 && nothingImported ? 'FAILED' : 'SUCCEEDED';
			await this.importsRepository.finishJob(job, status, this.clock.now());
		} catch (error) {
			if (error instanceof JobTakenOver) {
				this.logger.warn({ jobId: job.id }, 'Another worker took over the import, stopping');
				return;
			}
			this.logger.error({ err: error, jobId: job.id }, 'Import job failed');
			await this.importsRepository.finishJob(job, 'FAILED', this.clock.now(), {
				code: 'IMPORT_FAILED',
				message:
					error instanceof HttpError
						? `Pokémon Showdown answered with HTTP ${error.status}`
						: 'The import stopped unexpectedly',
			});
		} finally {
			lease.release();
		}
		await this.publishProgress(job);
	}

	/**
	 * Sends the job's heartbeat every HEARTBEAT_MS while it runs. `assertOwned` throws once a
	 * heartbeat finds the job was handed to another worker (this one looked dead).
	 */
	private keepAlive(job: ImportJobRecord) {
		let owned = true;
		const timer = setInterval(() => {
			this.importsRepository
				.touchJob(job.id, job.attempts, this.clock.now())
				.then((stillOwned) => {
					owned = owned && stillOwned;
				})
				.catch((error: unknown) => {
					this.logger.warn({ err: error, jobId: job.id }, 'Could not refresh the import heartbeat');
				});
		}, HEARTBEAT_MS);
		return {
			assertOwned: () => {
				if (!owned) {
					throw new JobTakenOver();
				}
			},
			release: () => clearInterval(timer),
		};
	}

	/** Imports the job's pending replays batch by batch, in the order they were pasted or found. */
	private async importPending(
		job: ImportJobRecord,
		context: IImportContext,
		assertOwned: () => void
	) {
		// Writes go one at a time, so games of one Bo3 set always find each other's match.
		const serially = createSerialQueue();
		let afterPosition = 0;
		let batch: Array<{ position: number; url: string }>;
		do {
			assertOwned();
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
					assertOwned();
					const result = await this.save(job, url, outcome);
					await this.importsRepository.recordReplay(job.id, position, result, this.clock.now());
					await this.publishProgress(job);
				});
			});
		} while (batch.length === BATCH_SIZE);
	}

	/** Every public replay of `username` across the format's ladders, newest first. */
	private async searchReplays(username: string, showdownIds: string[]): Promise<IReplayRef[]> {
		const found = new Map<string, number>();
		for (const formatId of showdownIds) {
			let before: number | undefined;
			do {
				// eslint-disable-next-line no-await-in-loop -- pages depend on the previous page
				const page = await this.showdown.searchReplays({ username, formatId, before });
				page.replays.forEach((replay) => found.set(replay.id, replay.uploadtime));
				// Stop if Showdown ever hands back a cursor that does not move on.
				const next: number | undefined = page.nextBefore ?? undefined;
				before = next !== undefined && (before === undefined || next < before) ? next : undefined;
			} while (before !== undefined);
		}
		return [...found].sort(([, a], [, b]) => b - a).map(([id]) => ({ id, password: null }));
	}

	/**
	 * Downloads (or reuses) and parses one replay and picks the team it is filed under; no database
	 * writes besides the replay cache.
	 */
	private async prepare(
		userId: string,
		ref: IReplayRef,
		{ names, formatByShowdownId, teamId, teams, baseOf }: IImportContext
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
		const team = teamId ?? findTeamForSix(game.selfSix, formatId, teams, baseOf);
		if (!team) {
			throw new ImportFailure(
				'NO_MATCHING_TEAM',
				`None of your teams has this six: ${game.selfSix.join(', ')}. Import the team, then this replay again.`
			);
		}
		return { kind: 'game', replayId: replay.id, formatId, teamId: team, game };
	}

	private async loadReplay(ref: IReplayRef): Promise<ReplayRecord> {
		const cached = await this.importsRepository.findReplay(ref.id);
		if (cached) {
			// A private replay is only served to someone who has its password.
			if (cached.password && cached.password !== ref.password) {
				throw new HttpError(replayUrl(ref), 404);
			}
			return cached.parserVersion < PARSER_VERSION ? this.parseAgain(cached) : cached;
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
			raw: toRaw(replay, replayUrl(ref)),
			bestOfSetId: findBestOfSetId(replay.log),
			parserVersion: PARSER_VERSION,
			createdAt: this.clock.now(),
		};
		await this.importsRepository.saveReplay(record);
		return record;
	}

	private async parseAgain(cached: ReplayRecord): Promise<ReplayRecord> {
		const { format, uploadtime, url } = cached.raw;
		const parsed = {
			raw: toRaw({ log: cached.log, format, uploadtime }, url),
			parserVersion: PARSER_VERSION,
		};
		await this.importsRepository.updateParsedReplay(cached.id, parsed);
		return { ...cached, ...parsed };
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
				teamId: outcome.teamId,
				formatId: outcome.formatId,
				replayId: outcome.replayId,
				game: outcome.game,
				notes: notesForReplay(job.payload, url),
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
