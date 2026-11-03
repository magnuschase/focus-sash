import type { ImportJobError } from '@focus-sash/contracts';

/** What happened to one replay of an import. */
export type ReplayResult =
	{ status: 'IMPORTED' } | { status: 'SKIPPED' } | { status: 'FAILED'; error: ImportJobError };
