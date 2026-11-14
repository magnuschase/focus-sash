import { Inject, Injectable } from '@nestjs/common';
import { and, asc, count, eq, inArray, isNotNull, isNull, or, sql, type SQL } from 'drizzle-orm';
import type { ArchetypesQuery, SaveArchetype } from '@focus-sash/contracts';
import {
	archetypeGroups,
	archetypeSpecies,
	archetypes,
	findArchetypeGroups,
	findMegaDex,
	formats,
	matchArchetypes,
	matches,
	opponentTeamMembers,
	retagMatches,
	species,
	type Database,
	type DatabaseExecutor,
} from '@focus-sash/db';
import { DATABASE } from '../../database/database.tokens';
import type { IArchetypeRecord, IArchetypesRepository } from './ArchetypesRepository.interface';

/** Rows of an archetype's Pokémon, in order, from one line per Pokémon. */
const toGroups = (
	rows: Array<{
		groupId: string;
		weight: number;
		required: boolean;
		speciesId: string;
		name: string;
		spriteId: string;
	}>
) => {
	const groups = new Map<string, IArchetypeRecord['groups'][number]>();
	rows.forEach(({ groupId, weight, required, speciesId, name, spriteId }) => {
		const group = groups.get(groupId) ?? { weight, required, pokemon: [] };
		group.pokemon.push({ speciesId, name, spriteId });
		groups.set(groupId, group);
	});
	return [...groups.values()];
};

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

	async findOpponentSixes(userId: string, formatId: string) {
		const rows = await this.db
			.select({ matchId: opponentTeamMembers.matchId, speciesId: opponentTeamMembers.speciesId })
			.from(opponentTeamMembers)
			.innerJoin(matches, eq(matches.id, opponentTeamMembers.matchId))
			.where(and(eq(matches.userId, userId), eq(matches.formatId, formatId)));
		const sixes = new Map<string, string[]>();
		rows.forEach(({ matchId, speciesId }) =>
			sixes.set(matchId, [...(sixes.get(matchId) ?? []), speciesId])
		);
		return [...sixes.values()];
	}

	async findSpeciesRecords(speciesIds: string[]) {
		if (!speciesIds.length) {
			return [];
		}
		return this.db
			.select({
				id: species.id,
				name: species.name,
				spriteId: species.spriteId,
				baseSpecies: species.baseSpecies,
				sameAs: species.sameAs,
			})
			.from(species)
			.where(inArray(species.id, [...new Set(speciesIds)]));
	}

	async findRules(userId: string, formatId: string) {
		const rows = await this.db
			.select({ id: archetypes.id, tagThreshold: archetypes.tagThreshold })
			.from(archetypes)
			.where(
				and(
					visibleTo(userId),
					eq(archetypes.formatId, formatId),
					isNotNull(archetypes.tagThreshold)
				)
			);
		const groups = await findArchetypeGroups(
			this.db,
			rows.map((row) => row.id)
		);
		return rows.map(({ id, tagThreshold }) => ({
			id,
			tagThreshold: tagThreshold ?? 0,
			groups: groups.get(id) ?? [],
		}));
	}

	findMegaDex(lookups: Parameters<typeof findMegaDex>[1]) {
		return findMegaDex(this.db, lookups);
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
					color: input.color,
					tagThreshold: input.tagThreshold,
				})
				.returning({ id: archetypes.id });
			const archetypeId = created?.id ?? '';
			await this.saveGroups(tx, archetypeId, input.groups);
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
					color: input.color,
					tagThreshold: input.tagThreshold,
				})
				.where(eq(archetypes.id, archetypeId));
			// Its Pokémon go with their rows.
			await tx.delete(archetypeGroups).where(eq(archetypeGroups.archetypeId, archetypeId));
			await this.saveGroups(tx, archetypeId, input.groups);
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

	private async saveGroups(
		tx: DatabaseExecutor,
		archetypeId: string,
		groups: SaveArchetype['groups']
	) {
		// A tag given by hand only has no Pokémon.
		if (!groups.length) {
			return;
		}
		const saved = await tx
			.insert(archetypeGroups)
			.values(
				groups.map(({ weight, required }, position) => ({
					archetypeId,
					position,
					weight,
					required,
				}))
			)
			.returning({ id: archetypeGroups.id, position: archetypeGroups.position });
		const idAt = new Map(saved.map((group) => [group.position, group.id]));
		await tx.insert(archetypeSpecies).values(
			groups.flatMap(({ speciesIds }, position) =>
				speciesIds.map((speciesId) => ({
					archetypeId,
					groupId: idAt.get(position) ?? '',
					speciesId,
				}))
			)
		);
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
					archetypeId: archetypeGroups.archetypeId,
					groupId: archetypeGroups.id,
					weight: archetypeGroups.weight,
					required: archetypeGroups.required,
					speciesId: archetypeSpecies.speciesId,
					name: species.name,
					spriteId: species.spriteId,
				})
				.from(archetypeGroups)
				.innerJoin(archetypeSpecies, eq(archetypeSpecies.groupId, archetypeGroups.id))
				.innerJoin(species, eq(species.id, archetypeSpecies.speciesId))
				.where(inArray(archetypeGroups.archetypeId, ids))
				.orderBy(asc(archetypeGroups.position), asc(species.name)),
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
			color: row.color,
			tagThreshold: row.tagThreshold,
			updatedAt: row.updatedAt,
			groups: toGroups(speciesRows.filter((entry) => entry.archetypeId === row.id)),
			matches: totals.get(row.id) ?? 0,
		}));
	}
}
