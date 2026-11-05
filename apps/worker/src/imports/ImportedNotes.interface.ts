/** Notes an import files with a game, where the game and its match have none yet. */
export interface IImportedNotes {
	game: string | null;
	match: string | null;
	/** Tags of the match by name, given by hand. */
	tags: string[];
}
