import { Inject, Injectable } from '@nestjs/common';
import { and, asc, count, desc, eq, ilike, isNotNull, sql, type AnyColumn } from 'drizzle-orm';
import type { ItemsQuery, MovesQuery, SpeciesQuery } from '@focus-sash/contracts';
import { formats, items, moves, species, type Database } from '@focus-sash/db';
import type { IItemRecord, IMoveRecord, ISpeciesRecord } from '@focus-sash/integrations';
import { escapeLike } from '../../common/database/escapeLike';
import { DATABASE } from '../../database/database.tokens';
import type { IDexRepository } from './DexRepository.interface';

const UPSERT_CHUNK_SIZE = 500;

/** Autocomplete by name: names starting with the query come before names that merely contain it. */
const nameSearch = (name: AnyColumn, q: string | undefined) => {
	const escaped = q ? escapeLike(q) : undefined;
	return {
		where: escaped ? ilike(name, `%${escaped}%`) : undefined,
		prefixFirst: escaped ? [desc(sql`lower(${name}) like lower(${`${escaped}%`})`)] : [],
	};
};

@Injectable()
export class DexRepository implements IDexRepository {
	constructor(@Inject(DATABASE) private readonly db: Database) {}

	async findSpeciesPage({ page, pageSize, q }: SpeciesQuery) {
		const { where, prefixFirst } = nameSearch(species.name, q);
		const [rows, totals] = await Promise.all([
			this.db
				.select()
				.from(species)
				.where(where)
				.orderBy(...prefixFirst, asc(species.num), asc(species.name))
				.limit(pageSize)
				.offset((page - 1) * pageSize),
			this.db.select({ total: count() }).from(species).where(where),
		]);
		return { items: rows, total: totals[0]?.total ?? 0 };
	}

	async findSpecies(speciesId: string) {
		const [row] = await this.db.select().from(species).where(eq(species.id, speciesId)).limit(1);
		return row ?? null;
	}

	async findItemsPage({ page, pageSize, q, megaStone, champions }: ItemsQuery) {
		const search = nameSearch(items.name, q);
		const where = and(
			search.where,
			megaStone ? isNotNull(items.megaEvolvesTo) : undefined,
			champions ? eq(items.champions, true) : undefined
		);
		const [rows, totals] = await Promise.all([
			this.db
				.select()
				.from(items)
				.where(where)
				.orderBy(...search.prefixFirst, asc(items.name))
				.limit(pageSize)
				.offset((page - 1) * pageSize),
			this.db.select({ total: count() }).from(items).where(where),
		]);
		return { items: rows, total: totals[0]?.total ?? 0 };
	}

	async findMovesPage({ page, pageSize, q }: MovesQuery) {
		const { where, prefixFirst } = nameSearch(moves.name, q);
		const [rows, totals] = await Promise.all([
			this.db
				.select()
				.from(moves)
				.where(where)
				.orderBy(...prefixFirst, asc(moves.name))
				.limit(pageSize)
				.offset((page - 1) * pageSize),
			this.db.select({ total: count() }).from(moves).where(where),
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
							abilities: sql`excluded.abilities`,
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

	async countChampionsItems() {
		const [row] = await this.db
			.select({ total: count() })
			.from(items)
			.where(eq(items.champions, true));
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
							champions: sql`excluded.champions`,
							isNonstandard: sql`excluded.is_nonstandard`,
							updatedAt: sql`now()`,
						},
					});
			}
		});
		return records.length;
	}

	async countMoves() {
		const [row] = await this.db.select({ total: count() }).from(moves);
		return row?.total ?? 0;
	}

	async upsertMoves(records: IMoveRecord[]) {
		await this.db.transaction(async (tx) => {
			for (let start = 0; start < records.length; start += UPSERT_CHUNK_SIZE) {
				// eslint-disable-next-line no-await-in-loop -- chunks run sequentially inside one transaction
				await tx
					.insert(moves)
					.values(records.slice(start, start + UPSERT_CHUNK_SIZE))
					.onConflictDoUpdate({
						target: moves.id,
						set: {
							num: sql`excluded.num`,
							name: sql`excluded.name`,
							type: sql`excluded.type`,
							category: sql`excluded.category`,
							isNonstandard: sql`excluded.is_nonstandard`,
							updatedAt: sql`now()`,
						},
					});
			}
		});
		return records.length;
	}
}
