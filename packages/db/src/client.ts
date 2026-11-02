import { drizzle, type NodePgDatabase } from 'drizzle-orm/node-postgres';
import { Pool } from 'pg';
import * as schema from './schema';

export type Database = NodePgDatabase<typeof schema>;

export interface IDatabaseConnection {
	db: Database;
	pool: Pool;
}

export const createDatabase = (connectionString: string): IDatabaseConnection => {
	const pool = new Pool({ connectionString });
	const db = drizzle({ client: pool, schema, casing: 'snake_case' });
	return { db, pool };
};
