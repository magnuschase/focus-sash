import type { MatchResult, MatchSource } from '@focus-sash/contracts';

export interface IGamePick {
	speciesId: string;
	/** 1–2 lead, 3–4 back. */
	order: number;
	megaEvolved: boolean;
}

/** One of the team's games from any source, with what both sides brought. */
export interface ITeamGame {
	gameId: string;
	matchId: string;
	source: MatchSource;
	result: MatchResult | null;
	matchResult: MatchResult | null;
	playedAt: Date;
	/** In pick order. */
	selfPicks: IGamePick[];
	opponentPicks: IGamePick[];
	/** Species ids of the opponent's six as far as it is known. */
	opponentSix: string[];
}
