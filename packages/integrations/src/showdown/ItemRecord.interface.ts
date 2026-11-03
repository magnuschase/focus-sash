/** An item ready to be stored (same shape as the `items` table insert). */
export interface IItemRecord {
	id: string;
	num: number;
	name: string;
	spriteNum: number;
	megaEvolvesTo: string | null;
	/** Pokémon Champions has it. */
	champions: boolean;
	isNonstandard: string | null;
}
