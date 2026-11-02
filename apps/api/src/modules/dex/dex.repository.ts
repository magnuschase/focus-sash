import { Inject, Injectable } from '@nestjs/common';
import { asc, count, desc, ilike, sql } from 'drizzle-orm';
import type { SpeciesQuery } from '@focus-sash/contracts';
import { formats, items, species, type Database } from '@focus-sash/db';
import type { IItemRecord, ISpeciesRecord } from '@focus-sash/integrations';
import { escapeLike } from '../../common/database/escapeLike';
import { DATABASE } from '../../database/database.tokens';
import type { IDexRepository } from './DexRepository.interface';

const UPSERT_CHUNK_SIZE = 500;

@Injectable()
export class DexRepository implements IDexRepository {
	constructor(@Inject(DATABASE) private readonly db: Database) {}

	async findSpeciesPage({ page, pageSize, q }: SpeciesQuery) {
		const escaped = q ? escapeLike(q) : undefined;
		const where = escaped ? ilike(species.name, `%${escaped}%`) : undefined;
		// Autocomplete: names starting with the query come before names that merely contain it.
		const prefixFirst = escaped
			? desc(sql`lower(${species.name}) like lower(${`${escaped}%`})`)
			: undefined;

		const [rows, totals] = await Promise.all([
			this.db
				.select()
				.from(species)
				.where(where)
				.orderBy(...(prefixFirst ? [prefixFirst] : []), asc(species.num), asc(species.name))
				.limit(pageSize)
				.offset((page - 1) * pageSize),
			this.db.select({ total: count() }).from(species).where(where),
		]);
		return { items: rows, total: totals[0]?.total ?? 0 };
	}

	findFormats() {
		return this.db.select().from(formats).orderBy(desc(formats.isActive), asc(formats.name));
	}

	async countSpecies() {
		const [row] = await this.db.select({ total: count() }).from(species);
		return row?.total ?? 0;
	}

	async upsertSpecies(records: ISpeciesRecord[]) {
		await this.db.transaction(async (tx) => {
			for (let start = 0; start < records.length; start += UPSERT_CHUNK_SIZE) {
				// eslint-disable-next-line no-await-in-loop -- chunks run sequentially inside one transaction
				await tx
					.insert(species)
					.values(records.slice(start, start + UPSERT_CHUNK_SIZE))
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
							isNonstandard: sql`excluded.is_nonstandard`,
							updatedAt: sql`now()`,
						},
					});
			}
		});
		return records.length;
	}

	async countItems() {
		const [row] = await this.db.select({ total: count() }).from(items);
		return row?.total ?? 0;
	}

	async upsertItems(records: IItemRecord[]) {
		await this.db.transaction(async (tx) => {
			for (let start = 0; start < records.length; start += UPSERT_CHUNK_SIZE) {
				// eslint-disable-next-line no-await-in-loop -- chunks run sequentially inside one transaction
				await tx
					.insert(items)
					.values(records.slice(start, start + UPSERT_CHUNK_SIZE))
					.onConflictDoUpdate({
						target: items.id,
						set: {
							num: sql`excluded.num`,
							name: sql`excluded.name`,
							spriteNum: sql`excluded.sprite_num`,
							megaEvolvesTo: sql`excluded.mega_evolves_to`,
							isNonstandard: sql`excluded.is_nonstandard`,
							updatedAt: sql`now()`,
						},
					});
			}
		});
		return records.length;
	}
}
