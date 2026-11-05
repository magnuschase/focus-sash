/** Dex names for the packed names of an open team sheet. */
export interface ISheetNames {
	/** Item and move names by id. */
	items: Map<string, string>;
	moves: Map<string, string>;
	/** The abilities of each species of the six. */
	abilities: Map<string, string[]>;
	baseOf: (speciesId: string) => string;
}
