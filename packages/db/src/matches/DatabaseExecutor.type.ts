import type { Database } from '../client';

/** The database or an open transaction: both run the same queries. */
export type DatabaseExecutor = Pick<
	Database,
	'select' | 'insert' | 'update' | 'delete' | 'execute'
>;
