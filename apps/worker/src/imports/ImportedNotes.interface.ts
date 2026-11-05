import type { IImportedSet } from '@focus-sash/db';

/** Notes an import files with a game and its match, where they have none yet. */
export interface IImportedNotes {
	game: string | null;
	match: string | null;
	/** Tags of the match by name, given by hand. */
	tags: string[];
	/** Tags of the match by name the user took off. */
	hiddenTags: string[];
	roundLabel: string | null;
	/** The opponent's sets, for the Pokémon of the six that have none. */
	opponentTeam: IImportedSet[];
}
