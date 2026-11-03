import type { IImportJobError } from '@focus-sash/db';

/** Counters of a running import, saved to its job row after every replay. */
export interface IImportProgress {
	total: number;
	processed: number;
	imported: number;
	skipped: number;
	errors: IImportJobError[];
}
