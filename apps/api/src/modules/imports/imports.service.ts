import { Inject, Injectable } from '@nestjs/common';
import {
	IMPORT_JOB_KIND,
	ROUTING_KEY,
	type ImportJob,
	type ImportJobMessage,
	type ImportJobPage,
	type ImportJobReplayPage,
	type ImportJobReplaysQuery,
	type ImportJobsQuery,
	type ImportShowdownReplays,
	type ImportShowdownUser,
	type RefileImportedMatchesResult,
} from '@focus-sash/contracts';
import { findTeamForSix } from '@focus-sash/integrations';
import { InjectPinoLogger, PinoLogger } from 'nestjs-pino';
import {
	concatMap,
	filter,
	groupBy,
	interval,
	map,
	merge,
	mergeMap,
	throttleTime,
	type Observable,
} from 'rxjs';
import { ConflictError } from '../../common/errors/ConflictError';
import { NotFoundError } from '../../common/errors/NotFoundError';
import { pickPlayerName } from '../../common/showdown/pickPlayerName';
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
/** An import reports every replay; its browser gets at most one update per job this often. */
const PROGRESS_THROTTLE_MS = 250;

@Injectable()
export class ImportsService {
	constructor(
		@Inject(IMPORTS_REPOSITORY) private readonly importsRepository: IImportsRepository,
		@Inject(JOB_PUBLISHER) private readonly jobPublisher: IJobPublisher,
		private readonly events: ImportEventsBus,
		@InjectPinoLogger('ImportsService') private readonly logger: PinoLogger
	) {}

	async list(userId: string, query: ImportJobsQuery): Promise<ImportJobPage> {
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
	 * Server-sent events for all of the user's imports: an import on every change (`progress`, at
	 * most one per import every PROGRESS_THROTTLE_MS and always its latest state) and a `ping` every
	 * HEARTBEAT_MS so proxies keep the connection open. The stream stays open until the client leaves.
	 */
	watch(userId: string): Observable<IServerSentEvent> {
		const jobs$ = this.events.forUser(userId).pipe(
			groupBy((event) => event.jobId),
			mergeMap((events$) =>
				events$.pipe(
					throttleTime(PROGRESS_THROTTLE_MS, undefined, { leading: true, trailing: true })
				)
			),
			concatMap(({ jobId }) => this.importsRepository.findById(userId, jobId)),
			filter((job) => job !== null),
			map((job): IServerSentEvent => ({ type: 'progress', data: toImportJobResponse(job) }))
		);
		const pings$ = interval(HEARTBEAT_MS).pipe(
			map((): IServerSentEvent => ({ type: 'ping', data: '' }))
		);
		return merge(jobs$, pings$);
	}

	/**
	 * Business rules: links must be Showdown replays (duplicates are dropped) and the user needs a
	 * Showdown name to tell which side they played. Without a team, each replay goes to the user's
	 * team whose six matches its team preview. Imports queue up and run one at a time.
	 */
	async importReplays(userId: string, { teamId, urls }: ImportShowdownReplays): Promise<ImportJob> {
		await this.assertTeamAcceptsGames(userId, teamId ?? null);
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
			teamId: teamId ?? null,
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
		await this.assertTeamAcceptsGames(userId, teamId ?? null);
		if (!(await this.importsRepository.isFormatAvailable(formatId))) {
			throw new ValidationError([
				{ location: 'body', field: 'formatId', message: 'Unknown format' },
			]);
		}
		return this.enqueue({
			userId,
			teamId: teamId ?? null,
			kind: IMPORT_JOB_KIND.ShowdownUser,
			payload: { username, formatId },
			urls: [],
		});
	}

	/**
	 * Files every imported Showdown match under the user's team whose six matches its team preview,
	 * e.g. after an import put all of a name's replays under one team. Matches no team matches stay
	 * where they are; every move is stored as a revision of the match.
	 */
	async refileImportedMatches(userId: string): Promise<RefileImportedMatchesResult> {
		const [imported, teams, baseSpecies, showdownNames] = await Promise.all([
			this.importsRepository.findImportedMatches(userId),
			this.importsRepository.findTeamCandidates(userId),
			this.importsRepository.findBaseSpecies(),
			this.importsRepository.findShowdownNames(userId),
		]);
		const baseOf = (speciesId: string) => baseSpecies.get(speciesId) ?? speciesId;
		const moves: Array<{ matchId: string; teamId: string }> = [];
		let unmatched = 0;
		imported.forEach(({ matchId, teamId, formatId, opponentName, raw }) => {
			const player = pickPlayerName(raw, opponentName, showdownNames);
			const six = player === raw.p1 ? raw.team1 : raw.team2;
			const target = player ? findTeamForSix(six, formatId, teams, baseOf) : null;
			if (!target) {
				unmatched += 1;
			} else if (target !== teamId) {
				moves.push({ matchId, teamId: target });
			}
		});
		if (moves.length) {
			await this.importsRepository.moveMatches(moves, userId);
		}
		return {
			moved: moves.length,
			unchanged: imported.length - moves.length - unmatched,
			unmatched,
		};
	}

	/** A chosen team must be the user's and in use; matching by team preview needs some team. */
	private async assertTeamAcceptsGames(userId: string, teamId: string | null) {
		if (teamId === null) {
			if (!(await this.importsRepository.hasTeams(userId))) {
				throw new ConflictError(
					'Import your team first: replays are filed under the team whose six they show.',
					'NO_TEAMS'
				);
			}
			return;
		}
		const team = await this.importsRepository.findTeam(userId, teamId);
		if (!team) {
			throw new NotFoundError('Team not found', 'TEAM_NOT_FOUND');
		}
		if (team.archivedAt) {
			throw new ConflictError('Restore the team before importing games into it.', 'TEAM_ARCHIVED');
		}
	}

	/**
	 * Stores the job, then tells the worker. The job is queued either way: when the message cannot be
	 * sent, the worker's periodic sweep finds the job in the database.
	 */
	private async enqueue(newJob: INewImportJob): Promise<ImportJob> {
		const job = await this.importsRepository.create(newJob);
		const message: ImportJobMessage = { jobId: job.id };
		try {
			await this.jobPublisher.publish(ROUTING_KEY.ImportShowdown, message);
		} catch (error) {
			this.logger.warn(
				{ err: error, jobId: job.id },
				'Could not announce the import job; the worker sweep will start it'
			);
		}
		return toImportJobResponse(job);
	}
}
