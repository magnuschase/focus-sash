import { Inject, Injectable } from '@nestjs/common';
import {
	IMPORT_JOB_KIND,
	ROUTING_KEY,
	type ImportJob,
	type ImportJobMessage,
	type ImportJobPage,
	type ImportShowdownReplays,
	type ImportShowdownUser,
	type PaginationQuery,
} from '@focus-sash/contracts';
import { InjectPinoLogger, PinoLogger } from 'nestjs-pino';
import type { IClock } from '../../common/clock/Clock.interface';
import { CLOCK } from '../../common/clock/clock.provider';
import { isUniqueViolation } from '../../common/database/isUniqueViolation';
import { ConflictError } from '../../common/errors/ConflictError';
import { NotFoundError } from '../../common/errors/NotFoundError';
import { ServiceUnavailableError } from '../../common/errors/ServiceUnavailableError';
import { ValidationError } from '../../common/errors/ValidationError';
import type { IJobPublisher } from '../../messaging/JobPublisher.interface';
import { JOB_PUBLISHER } from '../../messaging/messaging.tokens';
import { toImportJobResponse } from './imports.mapper';
import { parseReplayLinks, toReplayLinks } from './imports.rules';
import { IMPORTS_REPOSITORY } from './imports.tokens';
import type { IImportsRepository, INewImportJob } from './ImportsRepository.interface';

@Injectable()
export class ImportsService {
	constructor(
		@Inject(IMPORTS_REPOSITORY) private readonly importsRepository: IImportsRepository,
		@Inject(JOB_PUBLISHER) private readonly jobPublisher: IJobPublisher,
		@Inject(CLOCK) private readonly clock: IClock,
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
			payload: { urls: toReplayLinks(refs) },
			total: refs.length,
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
			total: 0,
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
