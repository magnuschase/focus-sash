/** The matches to tag again: some by id, or all of a user's and/or of a format. */
export interface IRetagScope {
	matchIds?: string[];
	userId?: string;
	formatId?: string;
}
