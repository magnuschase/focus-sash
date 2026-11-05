import type { IShowteamSet } from '@focus-sash/integrations';

export interface IImportedPick {
	/** Species name as Showdown shows it, e.g. "Charizard" (mega forms reported on the base species). */
	name: string;
	megaEvolved: boolean;
	megaTurn: number | null;
}

/** One replay seen from the user's side, ready to be filed as a game of a match. */
export interface IImportedGame {
	opponentName: string;
	result: 'WIN' | 'LOSS' | null;
	bestOf: 1 | 3;
	gameNumber: number;
	/** Showdown's id of the Bo3 set; games sharing it belong to one match. */
	setId: string | null;
	playedAt: Date;
	/** The user's team preview, in order: tells which of their teams they played. */
	selfSix: string[];
	/** Opponent's team preview, in order. */
	opponentSix: string[];
	/** The opponent's open team sheet (items, abilities, natures, moves); empty without one. */
	opponentSheet: IShowteamSet[];
	/** In bring order: 1–2 lead, 3–4 back (only the Pokémon that actually came out). */
	selfPicks: IImportedPick[];
	opponentPicks: IImportedPick[];
}
