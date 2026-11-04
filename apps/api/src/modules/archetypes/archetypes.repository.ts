import { Inject, Injectable } from '@nestjs/common';
import { and, asc, count, eq, inArray, isNull, or, sql, type SQL } from 'drizzle-orm';
import type { ArchetypesQuery, SaveArchetype } from '@focus-sash/contracts';
import {
	archetypeSpecies,
	archetypes,
	formats,
	matchArchetypes,
	matches,
	retagMatches,
	species,
	type Database,
	type DatabaseExecutor,
} from '@focus-sash/db';
import { DATABASE } from '../../database/database.tokens';
import type { IArchetypeRecord, IArchetypesRepository } from './ArchetypesRepository.interface';

/** The archetypes a user sees: the presets and their own. */
const visibleTo = (userId: string) => or(isNull(archetypes.userId), eq(archetypes.userId, userId));

@Injectable()
export class ArchetypesRepository implements IArchetypesRepository {
	constructor(@Inject(DATABASE) private readonly db: Database) {}

	async findPage(userId: string, { formatId, page, pageSize }: ArchetypesQuery) {
		const where = and(visibleTo(userId), formatId ? eq(archetypes.formatId, formatId) : undefined);
		const [rows, totals] = await Promise.all([
			this.db
				.select({ id: archetypes.id })
				.from(archetypes)
				.where(where)
				.orderBy(sql`${archetypes.userId} is not null`, asc(sql`lower(${archetypes.name})`))
				.limit(pageSize)
				.offset((page - 1) * pageSize),
			this.db.select({ total: count() }).from(archetypes).where(where),
		]);
		return {
			items: await this.load(
				userId,
				inArray(
					archetypes.id,
					rows.map((row) => row.id)
				),
				rows.length
			),
			total: totals[0]?.total ?? 0,
		};
	}

	async findOne(userId: string, archetypeId: string) {
		const [record] = await this.load(
			userId,
			and(visibleTo(userId), eq(archetypes.id, archetypeId)),
			1
		);
		return record ?? null;
	}

	async formatExists(formatId: string) {
		const [row] = await this.db
			.select({ id: formats.id })
			.from(formats)
			.where(eq(formats.id, formatId))
			.limit(1);
		return Boolean(row);
	}

	async findKnownSpecies(speciesIds: string[]) {
		if (!speciesIds.length) {
			return [];
		}
		const rows = await this.db
			.select({ id: species.id })
			.from(species)
			.where(inArray(species.id, speciesIds));
		return rows.map((row) => row.id);
	}

	async create(input: Omit<SaveArchetype, 'preset'>, ownerId: string | null) {
		return this.db.transaction(async (tx) => {
			const [created] = await tx
				.insert(archetypes)
				.values({
					userId: ownerId,
					formatId: input.formatId,
					name: input.name,
					description: input.description,
					tagThreshold: input.tagThreshold,
				})
				.returning({ id: archetypes.id });
			const archetypeId = created?.id ?? '';
			await this.saveSpecies(tx, archetypeId, input.species);
			await retagMatches(tx, { formatId: input.formatId, userId: ownerId ?? undefined });
			return archetypeId;
		});
	}

	async update(archetypeId: string, input: Omit<SaveArchetype, 'preset'>, ownerId: string | null) {
		await this.db.transaction(async (tx) => {
			const [before] = await tx
				.select({ formatId: archetypes.formatId })
				.from(archetypes)
				.where(eq(archetypes.id, archetypeId));
			await tx
				.update(archetypes)
				.set({
					formatId: input.formatId,
					name: input.name,
					description: input.description,
					tagThreshold: input.tagThreshold,
				})
				.where(eq(archetypes.id, archetypeId));
			await tx.delete(archetypeSpecies).where(eq(archetypeSpecies.archetypeId, archetypeId));
			await this.saveSpecies(tx, archetypeId, input.species);
			// A tag of another format no longer applies: the user's go too.
			if (before && before.formatId !== input.formatId) {
				await tx.delete(matchArchetypes).where(eq(matchArchetypes.archetypeId, archetypeId));
			}
			await retagMatches(tx, { formatId: input.formatId, userId: ownerId ?? undefined });
		});
	}

	async delete(archetypeId: string) {
		await this.db.delete(archetypes).where(eq(archetypes.id, archetypeId));
	}

	private async saveSpecies(
		tx: DatabaseExecutor,
		archetypeId: string,
		list: SaveArchetype['species']
	) {
		// A tag given by hand only has no Pokémon.
		if (!list.length) {
			return;
		}
		await tx
			.insert(archetypeSpecies)
			.values(list.map(({ speciesId, weight }) => ({ archetypeId, speciesId, weight })));
	}

	/** Archetypes with their Pokémon and the user's tagged matches, in the order asked for. */
	private async load(userId: string, where: SQL | undefined, limit: number) {
		if (!limit) {
			return [];
		}
		const rows = await this.db
			.select()
			.from(archetypes)
			.where(where)
			.orderBy(sql`${archetypes.userId} is not null`, asc(sql`lower(${archetypes.name})`));
		const ids = rows.map((row) => row.id);
		if (!ids.length) {
			return [];
		}
		const [speciesRows, countRows] = await Promise.all([
			this.db
				.select({
					archetypeId: archetypeSpecies.archetypeId,
					speciesId: archetypeSpecies.speciesId,
					weight: archetypeSpecies.weight,
					name: species.name,
					spriteId: species.spriteId,
				})
				.from(archetypeSpecies)
				.innerJoin(species, eq(species.id, archetypeSpecies.speciesId))
				.where(inArray(archetypeSpecies.archetypeId, ids))
				.orderBy(sql`${archetypeSpecies.weight} desc`, asc(species.name)),
			this.db
				.select({ archetypeId: matchArchetypes.archetypeId, total: count() })
				.from(matchArchetypes)
				.innerJoin(matches, eq(matches.id, matchArchetypes.matchId))
				.where(
					and(
						inArray(matchArchetypes.archetypeId, ids),
						eq(matches.userId, userId),
						eq(matchArchetypes.hidden, false)
					)
				)
				.groupBy(matchArchetypes.archetypeId),
		]);
		const totals = new Map(countRows.map((row) => [row.archetypeId, row.total]));
		return rows.map((row): IArchetypeRecord => ({
			id: row.id,
			userId: row.userId,
			formatId: row.formatId,
			name: row.name,
			description: row.description,
			tagThreshold: row.tagThreshold,
			updatedAt: row.updatedAt,
			species: speciesRows
				.filter((entry) => entry.archetypeId === row.id)
				.map(({ speciesId, name, spriteId, weight }) => ({ speciesId, name, spriteId, weight })),
			matches: totals.get(row.id) ?? 0,
		}));
	}
}
