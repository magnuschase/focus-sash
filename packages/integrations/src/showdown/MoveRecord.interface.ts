/** A move ready to be stored (same shape as the `moves` table insert). */
export interface IMoveRecord {
	id: string;
	num: number;
	name: string;
	type: string;
	/** Physical, Special or Status. */
	category: string;
	isNonstandard: string | null;
}
