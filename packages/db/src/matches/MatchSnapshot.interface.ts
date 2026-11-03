/** A match with everything that hangs off it, as stored in each revision (ids and timestamps of rows left out). */
export interface IMatchSnapshot {
	match: {
		teamId: string;
		formatId: string;
		source: string;
		opponentName: string;
		roundLabel: string | null;
		bestOf: number;
		result: string | null;
		playedAt: string;
		notes: string;
	};
	opponentTeam: Array<{
		slot: number;
		speciesId: string;
		item: string | null;
		ability: string | null;
		nature: string | null;
		moves: string[];
	}>;
	games: Array<{
		gameNumber: number;
		result: string | null;
		replayId: string | null;
		playedAt: string | null;
		notes: string;
		picks: Array<{
			side: string;
			pickOrder: number;
			speciesId: string;
			megaEvolved: boolean;
			megaTurn: number | null;
		}>;
	}>;
}
