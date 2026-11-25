import type { MatchResult } from '@focus-sash/contracts';

/** A team to export, with its format. */
export interface IExportTeamRecord {
	id: string;
	name: string;
	pasteUrl: string | null;
	formatName: string;
	/** e.g. "M-C". */
	regulation: string | null;
}

/** A game of the team that has a Showdown replay, with its match. */
export interface IExportGameRecord {
	matchId: string;
	bestOf: number;
	opponentName: string;
	matchNotes: string;
	gameNumber: number;
	result: MatchResult | null;
	notes: string;
	playedAt: Date;
	replayId: string;
	replayPassword: string | null;
	log: string;
}

/** A planned opponent imported from a pokepaste, with its plans in species names. */
export interface IExportPlanRecord {
	name: string;
	notes: string;
	pasteUrl: string;
	plans: Array<{
		leads: string[];
		back: string[];
		notes: string;
		links: Array<{ url: string; note: string }>;
	}>;
}

export interface IVsRecorderRepository {
	findTeam(userId: string, teamId: string): Promise<IExportTeamRecord | null>;
	/** The user's Showdown names. */
	findShowdownNames(userId: string): Promise<string[]>;
	/** The team's games with a replay, oldest first, leaving out `excludeMatchIds`. */
	findReplayGames(
		userId: string,
		teamId: string,
		excludeMatchIds: string[]
	): Promise<IExportGameRecord[]>;
	/** The names of the tags each match shows. */
	findTagNames(matchIds: string[]): Promise<Map<string, string[]>>;
	/** The team's planned opponents that have a pokepaste link, in the planner's order. */
	findPastedPlans(teamId: string): Promise<IExportPlanRecord[]>;
	/** The active format of a regulation, e.g. "M-C". */
	findFormatOfRegulation(regulation: string): Promise<string | null>;
}
