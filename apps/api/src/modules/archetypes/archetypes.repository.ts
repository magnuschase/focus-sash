import { Inject, Injectable } from '@nestjs/common';
import {
	and,
	asc,
	count,
	eq,
	inArray,
	isNotNull,
	isNull,
	notInArray,
	or,
	sql,
	type SQL,
} from 'drizzle-orm';
import { shareFormats, type ArchetypesQuery, type SaveArchetype } from '@focus-sash/contracts';
import {
	archetypeAppliesTo,
	archetypeFormats,
	archetypeGroups,
	archetypeSpecies,
	archetypes,
	findArchetypeFormats,
	findArchetypeGroups,
	findArchetypesNamed,
	findMegaDex,
	formats,
	lockArchetypeNames,
	matchArchetypes,
	matches,
	opponentTeamMembers,
	plannedOpponentArchetypes,
	plannedOpponents,
	retagAllMatches,
	retagMatches,
	species,
	teams,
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
		const where = and(visibleTo(userId), formatId ? archetypeAppliesTo(formatId) : undefined);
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

	async findKnownFormats(formatIds: string[]) {
		if (!formatIds.length) {
			return [];
		}
		const rows = await this.db
			.select({ id: formats.id })
			.from(formats)
			.where(inArray(formats.id, formatIds));
		return rows.map((row) => row.id);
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
				and(visibleTo(userId), archetypeAppliesTo(formatId), isNotNull(archetypes.tagThreshold))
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
			if (!(await this.claimName(tx, input, ownerId))) {
				return null;
			}
			const [created] = await tx
				.insert(archetypes)
				.values({
					userId: ownerId,
					name: input.name,
					description: input.description,
					color: input.color,
					tagThreshold: input.tagThreshold,
				})
				.returning({ id: archetypes.id });
			const archetypeId = created?.id ?? '';
			await this.saveFormats(tx, archetypeId, input.formatIds);
			await this.saveGroups(tx, archetypeId, input.groups);
			await this.retag(tx, input.formatIds, ownerId);
			return archetypeId;
		});
	}

	async update(archetypeId: string, input: Omit<SaveArchetype, 'preset'>, ownerId: string | null) {
		return this.db.transaction(async (tx) => {
			if (!(await this.claimName(tx, input, ownerId, archetypeId))) {
				return false;
			}
			await tx
				.update(archetypes)
				.set({
					name: input.name,
					description: input.description,
					color: input.color,
					tagThreshold: input.tagThreshold,
				})
				.where(eq(archetypes.id, archetypeId));
			// Its Pokémon go with their rows.
			await tx.delete(archetypeGroups).where(eq(archetypeGroups.archetypeId, archetypeId));
			await this.saveGroups(tx, archetypeId, input.groups);
			await tx.delete(archetypeFormats).where(eq(archetypeFormats.archetypeId, archetypeId));
			await this.saveFormats(tx, archetypeId, input.formatIds);
			await this.deleteTagsOutside(tx, archetypeId, input.formatIds);
			await this.retag(tx, input.formatIds, ownerId);
			return true;
		});
	}

	async delete(archetypeId: string) {
		await this.db.delete(archetypes).where(eq(archetypes.id, archetypeId));
	}

	retagAllMatches() {
		return retagAllMatches(this.db);
	}

	/**
	 * Whether the owner has no other archetype of the name in any of its formats; until the
	 * transaction ends no one else can name one of theirs.
	 */
	private async claimName(
		tx: DatabaseExecutor,
		{ name, formatIds }: Pick<SaveArchetype, 'name' | 'formatIds'>,
		ownerId: string | null,
		archetypeId?: string
	) {
		await lockArchetypeNames(tx, ownerId);
		const named = await findArchetypesNamed(tx, ownerId, [name]);
		return ![...named.values()]
			.flat()
			.some((other) => other.id !== archetypeId && shareFormats(formatIds, other.formatIds));
	}

	private async saveFormats(tx: DatabaseExecutor, archetypeId: string, formatIds: string[]) {
		if (formatIds.length) {
			await tx
				.insert(archetypeFormats)
				.values([...new Set(formatIds)].map((formatId) => ({ archetypeId, formatId })));
		}
	}

	/** Deletes the tags of matches and planned opponents of formats the archetype does not apply to. */
	private async deleteTagsOutside(tx: DatabaseExecutor, archetypeId: string, formatIds: string[]) {
		if (!formatIds.length) {
			return;
		}
		await tx
			.delete(matchArchetypes)
			.where(
				and(
					eq(matchArchetypes.archetypeId, archetypeId),
					inArray(
						matchArchetypes.matchId,
						tx
							.select({ id: matches.id })
							.from(matches)
							.where(notInArray(matches.formatId, formatIds))
					)
				)
			);
		await tx
			.delete(plannedOpponentArchetypes)
			.where(
				and(
					eq(plannedOpponentArchetypes.archetypeId, archetypeId),
					inArray(
						plannedOpponentArchetypes.plannedOpponentId,
						tx
							.select({ id: plannedOpponents.id })
							.from(plannedOpponents)
							.innerJoin(teams, eq(teams.id, plannedOpponents.teamId))
							.where(notInArray(teams.formatId, formatIds))
					)
				)
			);
	}

	/** Tags the owner's matches (every user's, for a preset) of an archetype's formats again. */
	private retag(tx: DatabaseExecutor, formatIds: string[], ownerId: string | null) {
		return retagMatches(tx, {
			formatIds: formatIds.length ? formatIds : undefined,
			userId: ownerId ?? undefined,
		});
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
		const [restrictions, speciesRows, countRows] = await Promise.all([
			findArchetypeFormats(this.db, ids),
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
				.select({
					archetypeId: matchArchetypes.archetypeId,
					formatId: matches.formatId,
					matches: count(),
				})
				.from(matchArchetypes)
				.innerJoin(matches, eq(matches.id, matchArchetypes.matchId))
				.where(
					and(
						inArray(matchArchetypes.archetypeId, ids),
						eq(matches.userId, userId),
						eq(matchArchetypes.hidden, false)
					)
				)
				.groupBy(matchArchetypes.archetypeId, matches.formatId)
				.orderBy(asc(matches.formatId)),
		]);
		return rows.map((row): IArchetypeRecord => ({
			id: row.id,
			userId: row.userId,
			formatIds: restrictions.get(row.id) ?? [],
			name: row.name,
			description: row.description,
			color: row.color,
			tagThreshold: row.tagThreshold,
			updatedAt: row.updatedAt,
			groups: toGroups(speciesRows.filter((entry) => entry.archetypeId === row.id)),
			matchesByFormat: countRows
				.filter((entry) => entry.archetypeId === row.id)
				.map((entry) => ({ formatId: entry.formatId, matches: entry.matches })),
		}));
	}
}
