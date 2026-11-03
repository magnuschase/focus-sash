import type { RawGame } from '@focus-sash/pasrs';

export interface IPasrsGameRecord {
	raw: RawGame;
	/** The match's opponent, which tells the user's side of the replay. */
	opponentName: string;
}

export interface IPasrsSpeciesRecord {
	id: string;
	name: string;
	baseSpecies: string;
	spriteId: string;
}

export interface IPasrsRepository {
	/** The user's team, or null when it does not exist or belongs to someone else. */
	findTeam(userId: string, teamId: string): Promise<{ pasteText: string | null } | null>;
	/** The team's games that came from a Showdown replay, oldest replay first. */
	findReplayGames(userId: string, teamId: string): Promise<IPasrsGameRecord[]>;
	findShowdownNames(userId: string): Promise<string[]>;
	findSpecies(ids: string[]): Promise<IPasrsSpeciesRecord[]>;
}
