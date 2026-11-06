import type { MatchSource, PaletteColor } from '@focus-sash/contracts';
import type { IArchetypeTag } from './ArchetypeTag.interface';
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

/** A team of the user's with its six, for the archetype matrix. */
export interface IMatrixTeamRecord {
	id: string;
	name: string;
	isActive: boolean;
	archived: boolean;
	six: Array<{ speciesId: string; name: string; spriteId: string }>;
}

/** The record of one team's games against one archetype. */
export interface IMatrixCellRecord {
	teamId: string;
	archetypeId: string;
	archetypeName: string;
	archetypeColor: PaletteColor | null;
	wins: number;
	losses: number;
	games: number;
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
	/** The archetypes the matches are tagged with, not those taken off. */
	findArchetypeTags(matchIds: string[]): Promise<IArchetypeTag[]>;
	/** The user's teams of the format with their six, active first, then by name. */
	findTeamsOfFormat(userId: string, formatId: string): Promise<IMatrixTeamRecord[]>;
	/** Each team's record of games against each archetype, leaving out `excludeMatchIds`. */
	findMatrixCells(
		userId: string,
		formatId: string,
		excludeMatchIds: string[]
	): Promise<IMatrixCellRecord[]>;
}
