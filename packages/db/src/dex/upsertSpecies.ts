import { sql } from 'drizzle-orm';
import { species } from '../schema';
import type { Database } from '../client';

/** Rows per insert, well below Postgres' limit on bound parameters. */
const CHUNK_SIZE = 500;

/**
 * Stores every species and form from the source, as one transaction: new ones are added and known ones
 * updated. Returns how many were given.
 */
export const upsertSpecies = async (db: Database, records: Array<typeof species.$inferInsert>) => {
	await db.transaction(async (tx) => {
		for (let start = 0; start < records.length; start += CHUNK_SIZE) {
			// eslint-disable-next-line no-await-in-loop -- chunks run in order inside the transaction
			await tx
				.insert(species)
				.values(records.slice(start, start + CHUNK_SIZE))
				.onConflictDoUpdate({
					target: species.id,
					set: {
						num: sql`excluded.num`,
						name: sql`excluded.name`,
						baseSpecies: sql`excluded.base_species`,
						forme: sql`excluded.forme`,
						types: sql`excluded.types`,
						spriteId: sql`excluded.sprite_id`,
						isMega: sql`excluded.is_mega`,
						sameAs: sql`excluded.same_as`,
						outOfBattle: sql`excluded.out_of_battle`,
						isCosmetic: sql`excluded.is_cosmetic`,
						abilities: sql`excluded.abilities`,
						isNonstandard: sql`excluded.is_nonstandard`,
						updatedAt: sql`now()`,
					},
				});
		}
	});
	return records.length;
};
