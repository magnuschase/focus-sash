import type { GamesQuery, MatchesQuery } from '@focus-sash/contracts';
import type { games, matches } from '@focus-sash/db';
import type { RawGame } from '@focus-sash/pasrs';

export type MatchRecord = typeof matches.$inferSelect;

export interface IGameRecord {
	id: string;
	matchId: string;
	gameNumber: number;
	result: (typeof games.$inferSelect)['result'];
	/** The game's own time, or else its match's. */
	playedAt: Date;
	notes: string;
	source: MatchRecord['source'];
	opponentName: string;
	bestOf: number;
	replay: {
		id: string;
		password: string | null;
		raw: Pick<RawGame, 'p1' | 'p2' | 'elo'>;
	} | null;
}

export interface IPickRecord {
	gameId: string;
	side: 'SELF' | 'OPPONENT';
	order: number;
	speciesId: string;
	megaEvolved: boolean;
}

export interface IMatchesRepository {
	isOwnTeam(userId: string, teamId: string): Promise<boolean>;
	/** The team's matches, newest first. */
	findMatchPage(
		userId: string,
		query: MatchesQuery
	): Promise<{ items: MatchRecord[]; total: number }>;
	/** The team's games, newest first. */
	findGamePage(userId: string, query: GamesQuery): Promise<{ items: IGameRecord[]; total: number }>;
	/** Games of the matches, in game order. */
	findGamesOfMatches(matchIds: string[]): Promise<IGameRecord[]>;
	findPicks(gameIds: string[]): Promise<IPickRecord[]>;
	/** Species ids of the matches' opponent sixes, in slot order. */
	findOpponentSixes(matchIds: string[]): Promise<Map<string, string[]>>;
	findSpecies(ids: string[]): Promise<Array<{ id: string; name: string; spriteId: string }>>;
	findShowdownNames(userId: string): Promise<string[]>;
}
