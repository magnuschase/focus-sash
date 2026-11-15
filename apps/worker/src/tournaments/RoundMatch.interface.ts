import type { TournamentSource } from '@focus-sash/contracts';
import type { LimitlessResult } from '@focus-sash/integrations';

/** A tournament round as the match it is stored as. */
export interface IRoundMatch {
	userId: string;
	teamId: string;
	formatId: string;
	tournamentId: string;
	source: TournamentSource;
	/** The round's key in the tournament, e.g. "3" or "7:T8-3". */
	roundKey: string;
	/** e.g. "Sunday Cup · Swiss R3". */
	roundLabel: string;
	opponentName: string;
	bestOf: 1 | 3;
	result: LimitlessResult;
	/** Each game's result; null when not known. */
	games: Array<LimitlessResult | null>;
	playedAt: Date;
	/** From their team sheet, with the species the dex has. */
	opponentTeam: Array<{
		speciesId: string;
		item: string | null;
		ability: string | null;
		nature: string | null;
		moves: string[];
	}>;
}
