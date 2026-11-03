import type { MatchSource } from '@focus-sash/contracts';
import type { IReplayMovesRecord } from './ReplayMovesRecord.interface';
import type { ISpeciesRecord } from './SpeciesRecord.interface';
import type { ITeamGame } from './TeamGame.interface';
import type { ITeamMemberRecord } from './TeamMemberRecord.interface';

export interface ITeamGamesFilter {
	userId: string;
	teamId: string;
	/** All sources when empty. */
	sources: MatchSource[];
	/** Matches filed under the team that are not its own (another six in team preview). */
	excludeMatchIds: string[];
}

export interface IAnalyticsRepository {
	/** True when the team exists and is the user's. */
	isOwnTeam(userId: string, teamId: string): Promise<boolean>;
	findMembers(teamId: string): Promise<ITeamMemberRecord[]>;
	/** The team's games with both sides' picks and the opponent's six, oldest first. */
	findGames(filter: ITeamGamesFilter): Promise<ITeamGame[]>;
	findReplayMoves(filter: ITeamGamesFilter): Promise<IReplayMovesRecord[]>;
	findShowdownNames(userId: string): Promise<string[]>;
	findSpecies(ids: string[]): Promise<ISpeciesRecord[]>;
}
