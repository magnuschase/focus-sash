import { sql } from 'drizzle-orm';
import { items } from '../schema';
import type { Database } from '../client';

/** Rows per insert, well below Postgres' limit on bound parameters. */
const CHUNK_SIZE = 500;

/**
 * Stores every held item from the source, as one transaction: new ones are added and known ones
 * updated. Returns how many were given.
 */
export const upsertItems = async (db: Database, records: Array<typeof items.$inferInsert>) => {
	await db.transaction(async (tx) => {
		for (let start = 0; start < records.length; start += CHUNK_SIZE) {
			// eslint-disable-next-line no-await-in-loop -- chunks run in order inside the transaction
			await tx
				.insert(items)
				.values(records.slice(start, start + CHUNK_SIZE))
				.onConflictDoUpdate({
					target: items.id,
					set: {
						num: sql`excluded.num`,
						name: sql`excluded.name`,
						spriteNum: sql`excluded.sprite_num`,
						megaEvolvesTo: sql`excluded.mega_evolves_to`,
						champions: sql`excluded.champions`,
						isNonstandard: sql`excluded.is_nonstandard`,
						updatedAt: sql`now()`,
					},
				});
		}
	});
	return records.length;
};
