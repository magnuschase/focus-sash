import { sql } from 'drizzle-orm';
import type { DatabaseExecutor } from '../matches/DatabaseExecutor.type';

/**
 * Lets one transaction at a time name an owner's archetypes (the presets without one), until it ends.
 * Names may repeat across formats but not in one, which no unique index can say: read the names after
 * taking the lock.
 */
export const lockArchetypeNames = async (db: DatabaseExecutor, ownerId: string | null) => {
	await db.execute(
		sql`select pg_advisory_xact_lock(hashtext('archetype_names'), hashtext(${ownerId ?? ''}))`
	);
};
