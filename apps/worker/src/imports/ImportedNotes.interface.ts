import type { IFiledGame, IFiledMatch, IImportedSet } from '@focus-sash/db';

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
	/** The match and this game of it as a team file has them; null for other imports. */
	filed: { match: IFiledMatch; game: IFiledGame | null } | null;
}
