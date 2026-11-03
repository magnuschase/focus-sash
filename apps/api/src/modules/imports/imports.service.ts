import { Inject, Injectable } from '@nestjs/common';
import {
	IMPORT_JOB_KIND,
	IMPORT_JOB_STATUS,
	ROUTING_KEY,
	type ImportJob,
	type ImportJobMessage,
	type ImportJobPage,
	type ImportJobReplayPage,
	type ImportJobReplaysQuery,
	type ImportShowdownReplays,
	type ImportShowdownUser,
	type PaginationQuery,
} from '@focus-sash/contracts';
import { InjectPinoLogger, PinoLogger } from 'nestjs-pino';
import {
	concatMap,
	distinctUntilChanged,
	interval,
	map,
	merge,
	of,
	takeWhile,
	type Observable,
} from 'rxjs';
import type { IClock } from '../../common/clock/Clock.interface';
import { CLOCK } from '../../common/clock/clock.provider';
import { isUniqueViolation } from '../../common/database/isUniqueViolation';
import { ConflictError } from '../../common/errors/ConflictError';
import { NotFoundError } from '../../common/errors/NotFoundError';
import { ServiceUnavailableError } from '../../common/errors/ServiceUnavailableError';
import { ValidationError } from '../../common/errors/ValidationError';
import type { IJobPublisher } from '../../messaging/JobPublisher.interface';
import { JOB_PUBLISHER } from '../../messaging/messaging.tokens';
import { ImportEventsBus } from './import-events.bus';
import type { IServerSentEvent } from './ServerSentEvent.interface';
import { toImportJobReplayResponse, toImportJobResponse } from './imports.mapper';
import { parseReplayLinks, toReplayLinks } from './imports.rules';
import { IMPORTS_REPOSITORY } from './imports.tokens';
import type { IImportsRepository, INewImportJob } from './ImportsRepository.interface';

const HEARTBEAT_MS = 15_000;

const isFinished = (job: ImportJob | '') =>
	job !== '' &&
	(job.status === IMPORT_JOB_STATUS.Succeeded || job.status === IMPORT_JOB_STATUS.Failed);

@Injectable()
export class ImportsService {
	constructor(
		@Inject(IMPORTS_REPOSITORY) private readonly importsRepository: IImportsRepository,
		@Inject(JOB_PUBLISHER) private readonly jobPublisher: IJobPublisher,
		@Inject(CLOCK) private readonly clock: IClock,
		private readonly events: ImportEventsBus,
		@InjectPinoLogger('ImportsService') private readonly logger: PinoLogger
	) {}

	async list(userId: string, query: PaginationQuery): Promise<ImportJobPage> {
		const { items, total } = await this.importsRepository.findPage(userId, query);
		return {
			items: items.map(toImportJobResponse),
			page: query.page,
			pageSize: query.pageSize,
			total,
		};
	}

	async get(userId: string, jobId: string): Promise<ImportJob> {
		const job = await this.importsRepository.findById(userId, jobId);
		if (!job) {
			throw new NotFoundError('Import not found', 'IMPORT_NOT_FOUND');
		}
		return toImportJobResponse(job);
	}

	/** The import's replays in order, e.g. only the failed ones with the reason for each. */
	async listReplays(
		userId: string,
		jobId: string,
		query: ImportJobReplaysQuery
	): Promise<ImportJobReplayPage> {
		await this.get(userId, jobId);
		const { items, total } = await this.importsRepository.findReplayPage(jobId, query);
		return {
			items: items.map(toImportJobReplayResponse),
			page: query.page,
			pageSize: query.pageSize,
			total,
		};
	}

	/**
	 * Server-sent events for an import: the job on every change (`progress`), a `ping` every
	 * HEARTBEAT_MS so proxies keep the connection open, and the end of the stream once it finished.
	 * Call `get` first: it checks ownership.
	 */
	watch(userId: string, jobId: string): Observable<IServerSentEvent> {
		// Read once right away, so a change made before the subscription is not missed.
		const jobs$ = merge(of(null), this.events.forJob(jobId)).pipe(
			concatMap(() => this.get(userId, jobId)),
			distinctUntilChanged(
				(previous, next) =>
					previous.status === next.status &&
					previous.processed === next.processed &&
					previous.total === next.total
			),
			map((job): IServerSentEvent => ({ type: 'progress', data: job }))
		);
		const pings$ = interval(HEARTBEAT_MS).pipe(
			map((): IServerSentEvent => ({ type: 'ping', data: '' }))
		);
		return merge(jobs$, pings$).pipe(
			takeWhile((event) => event.type === 'ping' || !isFinished(event.data), true)
		);
	}

	/**
	 * Business rules: links must be Showdown replays (duplicates are dropped), the user needs a
	 * Showdown name to tell which side they played, and only one import runs at a time.
	 */
	async importReplays(userId: string, { teamId, urls }: ImportShowdownReplays): Promise<ImportJob> {
		await this.assertTeamAcceptsGames(userId, teamId);
		const { refs, invalid } = parseReplayLinks(urls);
		if (invalid.length) {
			throw new ValidationError(
				invalid.map((index) => ({
					location: 'body',
					field: `urls.${index}`,
					message: 'Not a Pokémon Showdown replay link',
				}))
			);
		}
		if (!(await this.importsRepository.hasShowdownAlias(userId))) {
			throw new ConflictError(
				'Add your Showdown name in your profile first, so imports know which side you played.',
				'NO_SHOWDOWN_ALIAS'
			);
		}
		return this.enqueue({
			userId,
			teamId,
			kind: IMPORT_JOB_KIND.ShowdownReplays,
			payload: null,
			urls: toReplayLinks(refs),
		});
	}

	/** Imports every public replay of `username` in the format (its Bo1 and Bo3 ladders). */
	async importUser(
		userId: string,
		{ teamId, username, formatId }: ImportShowdownUser
	): Promise<ImportJob> {
		await this.assertTeamAcceptsGames(userId, teamId);
		if (!(await this.importsRepository.isFormatAvailable(formatId))) {
			throw new ValidationError([
				{ location: 'body', field: 'formatId', message: 'Unknown format' },
			]);
		}
		return this.enqueue({
			userId,
			teamId,
			kind: IMPORT_JOB_KIND.ShowdownUser,
			payload: { username, formatId },
			urls: [],
		});
	}

	private async assertTeamAcceptsGames(userId: string, teamId: string) {
		const team = await this.importsRepository.findTeam(userId, teamId);
		if (!team) {
			throw new NotFoundError('Team not found', 'TEAM_NOT_FOUND');
		}
		if (team.archivedAt) {
			throw new ConflictError('Restore the team before importing games into it.', 'TEAM_ARCHIVED');
		}
	}

	private async enqueue(newJob: INewImportJob): Promise<ImportJob> {
		let job;
		try {
			job = await this.importsRepository.create(newJob);
		} catch (error) {
			if (isUniqueViolation(error, 'import_jobs_one_unfinished_per_user')) {
				throw new ConflictError(
					'Another import is still running. Start the next one when it finishes.',
					'IMPORT_IN_PROGRESS'
				);
			}
			throw error;
		}

		const message: ImportJobMessage = { jobId: job.id };
		try {
			await this.jobPublisher.publish(ROUTING_KEY.ImportShowdown, message);
		} catch (error) {
			this.logger.error({ err: error, jobId: job.id }, 'Could not queue the import job');
			await this.importsRepository.markFailed(
				job.id,
				'The import queue is unavailable',
				this.clock.now()
			);
			throw new ServiceUnavailableError(
				'Imports are unavailable right now. Try again in a minute.',
				'QUEUE_UNAVAILABLE'
			);
		}
		return toImportJobResponse(job);
	}
}
