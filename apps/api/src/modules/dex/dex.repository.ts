import { Inject, Injectable } from '@nestjs/common';
import {
	and,
	asc,
	count,
	desc,
	eq,
	ilike,
	isNotNull,
	isNull,
	sql,
	type AnyColumn,
} from 'drizzle-orm';
import type { ItemsQuery, MovesQuery, SpeciesQuery } from '@focus-sash/contracts';
import {
	formats,
	items,
	moves,
	species,
	upsertItems as upsertItemsRows,
	upsertMoves as upsertMovesRows,
	retagAllMatches,
	upsertSpecies as upsertSpeciesRows,
	type Database,
} from '@focus-sash/db';
import type { IItemRecord, IMoveRecord, ISpeciesRecord } from '@focus-sash/integrations';
import { escapeLike } from '../../common/database/escapeLike';
import { DATABASE } from '../../database/database.tokens';
import type { IDexRepository } from './DexRepository.interface';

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

	/** Forms that only look different are left out: their species stands for them. */
	async findSpeciesPage({ page, pageSize, q }: SpeciesQuery) {
		const search = nameSearch(species.name, q);
		const { prefixFirst } = search;
		const where = and(search.where, eq(species.isCosmetic, false));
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

	/** Active ones first, each lot newest regulation first, so pickers start with the current one. */
	findFormats() {
		return this.db
			.select()
			.from(formats)
			.orderBy(desc(formats.isActive), desc(formats.regulation), asc(formats.name));
	}

	async countSpecies() {
		const [row] = await this.db.select({ total: count() }).from(species);
		return row?.total ?? 0;
	}

	async countSpeciesToResync() {
		const [row] = await this.db
			.select({ total: count() })
			.from(species)
			.where(isNull(species.sameAs));
		return row?.total ?? 0;
	}

	retagAllMatches() {
		return retagAllMatches(this.db);
	}

	upsertSpecies(records: ISpeciesRecord[]) {
		return upsertSpeciesRows(this.db, records);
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

	upsertItems(records: IItemRecord[]) {
		return upsertItemsRows(this.db, records);
	}

	async countMoves() {
		const [row] = await this.db.select({ total: count() }).from(moves);
		return row?.total ?? 0;
	}

	upsertMoves(records: IMoveRecord[]) {
		return upsertMovesRows(this.db, records);
	}
}
