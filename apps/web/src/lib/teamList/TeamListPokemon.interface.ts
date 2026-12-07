/** One Pokémon as the team list has it; what is not known stays empty, to write in by hand. */
export interface ITeamListPokemon {
	name: string;
	statAlignment: string;
	ability: string;
	item: string;
	moves: string[];
	/** HP, Atk, Def, Sp. Atk, Sp. Def and Speed as the game shows them; null when not known. */
	stats: number[] | null;
}
