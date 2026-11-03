/** What made a revision of a match: the user's edit, an import or a tournament sync. */
export const REVISION_SOURCE = {
	User: 'USER',
	Import: 'IMPORT',
	Sync: 'SYNC',
} as const;

export type RevisionSource = (typeof REVISION_SOURCE)[keyof typeof REVISION_SOURCE];
