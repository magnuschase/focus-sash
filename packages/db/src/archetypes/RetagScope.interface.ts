/** The matches to tag again: some by id, or all of a user's and/or of some formats. */
export interface IRetagScope {
	matchIds?: string[];
	userId?: string;
	/** Every format's when left out. */
	formatIds?: string[];
}
