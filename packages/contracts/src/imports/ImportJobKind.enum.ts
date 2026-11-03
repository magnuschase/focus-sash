export const IMPORT_JOB_KIND = {
	/** Replay links pasted by the user. */
	ShowdownReplays: 'SHOWDOWN_REPLAYS',
	/** Every public replay of a Showdown name in a format. */
	ShowdownUser: 'SHOWDOWN_USER',
} as const;

export type ImportJobKind = (typeof IMPORT_JOB_KIND)[keyof typeof IMPORT_JOB_KIND];
