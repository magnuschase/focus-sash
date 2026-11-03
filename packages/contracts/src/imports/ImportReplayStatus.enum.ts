export const IMPORT_REPLAY_STATUS = {
	Pending: 'PENDING',
	Imported: 'IMPORTED',
	/** Already in the user's notes. */
	Skipped: 'SKIPPED',
	Failed: 'FAILED',
} as const;

export type ImportReplayStatus = (typeof IMPORT_REPLAY_STATUS)[keyof typeof IMPORT_REPLAY_STATUS];
