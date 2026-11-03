import { Inject, Injectable } from '@nestjs/common';
import type {
	AnalyticsQuery,
	TeamMatchups,
	TeamMoves,
	TeamOverview,
	TeamUsage,
} from '@focus-sash/contracts';
import { toId } from '@focus-sash/integrations';
import { NotFoundError } from '../../common/errors/NotFoundError';
import { TeamFitsService } from '../matches/team-fits.service';
import { ANALYTICS_REPOSITORY } from './analytics.tokens';
import type { IAnalyticsRepository, ITeamGamesFilter } from './AnalyticsRepository.interface';
import { computeMatchups } from './computeMatchups';
import { computeMoves } from './computeMoves';
import { computeOverview } from './computeOverview';
import { computeUsage } from './computeUsage';
import type { MonLookup } from './MonLookup.type';
import type { ITeamGame } from './TeamGame.interface';

/** Every opponent species the games mention: their sixes and what they brought. */
const opponentSpecies = (games: ITeamGame[]) =>
	games.flatMap((game) => [
		...game.opponentSix,
		...game.opponentPicks.map((pick) => pick.speciesId),
	]);

/**
 * Team statistics over every source of games (Showdown replays, manual notes, tournaments): they
 * come from the stored picks and opponent sixes, so manual notes count like replays. Move usage is
 * the exception: only replay logs record moves. Imported matches outside the team are left out.
 */
@Injectable()
export class AnalyticsService {
	constructor(
		@Inject(ANALYTICS_REPOSITORY) private readonly analyticsRepository: IAnalyticsRepository,
		private readonly teamFits: TeamFitsService
	) {}

	async overview(userId: string, query: AnalyticsQuery): Promise<TeamOverview> {
		const filter = await this.ownTeam(userId, query);
		return computeOverview(await this.analyticsRepository.findGames(filter));
	}

	async usage(userId: string, query: AnalyticsQuery): Promise<TeamUsage> {
		const filter = await this.ownTeam(userId, query);
		const [games, members] = await Promise.all([
			this.analyticsRepository.findGames(filter),
			this.analyticsRepository.findMembers(filter.teamId),
		]);
		const { mon, baseOf } = await this.lookups([
			...members.map((member) => member.speciesId),
			...games.flatMap((game) => game.selfPicks.map((pick) => pick.speciesId)),
		]);
		return computeUsage(games, members, mon, baseOf);
	}

	async matchups(userId: string, query: AnalyticsQuery): Promise<TeamMatchups> {
		const filter = await this.ownTeam(userId, query);
		const games = await this.analyticsRepository.findGames(filter);
		const { mon } = await this.lookups(opponentSpecies(games));
		return computeMatchups(games, mon);
	}

	async moves(userId: string, query: AnalyticsQuery): Promise<TeamMoves> {
		const filter = await this.ownTeam(userId, query);
		const [replays, members, showdownNames] = await Promise.all([
			this.analyticsRepository.findReplayMoves(filter),
			this.analyticsRepository.findMembers(filter.teamId),
			this.analyticsRepository.findShowdownNames(userId),
		]);
		const { mon } = await this.lookups(members.map((member) => member.speciesId));
		return computeMoves(replays, members, showdownNames, mon);
	}

	private async ownTeam(userId: string, { teamId, source }: AnalyticsQuery) {
		if (!(await this.analyticsRepository.isOwnTeam(userId, teamId))) {
			throw new NotFoundError('Team not found', 'TEAM_NOT_FOUND');
		}
		// Imported matches whose six is another team's are not this team's games.
		const filter: ITeamGamesFilter = {
			userId,
			teamId,
			sources: source ?? [],
			excludeMatchIds: await this.teamFits.outsideMatchIds(userId, teamId),
		};
		return filter;
	}

	/** Names and sprites of the given species, and their base species. */
	private async lookups(speciesIds: string[]) {
		const records = new Map(
			(await this.analyticsRepository.findSpecies(speciesIds)).map((record) => [record.id, record])
		);
		const mon: MonLookup = (speciesId) => {
			const record = records.get(speciesId);
			return {
				speciesId,
				name: record?.name ?? speciesId,
				spriteId: record?.spriteId ?? null,
			};
		};
		const baseOf = (speciesId: string) => {
			const record = records.get(speciesId);
			return record ? toId(record.baseSpecies) : speciesId;
		};
		return { mon, baseOf };
	}
}
