/** What the notes say of a Pokémon of the opponent's six. */
export interface IOpponentSet {
	speciesId: string;
	item: string | null;
	ability: string | null;
	nature: string | null;
	moves: string[];
}
