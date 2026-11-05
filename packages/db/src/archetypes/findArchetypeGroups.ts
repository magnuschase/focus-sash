import { asc, eq, inArray } from 'drizzle-orm';
import type { IArchetypeGroupRule } from '@focus-sash/contracts';
import { archetypeGroups, archetypeSpecies } from '../schema';
import type { DatabaseExecutor } from '../matches/DatabaseExecutor.type';

/** The rows of Pokémon of the archetypes, in order, by archetype; none for a tag by hand. */
export const findArchetypeGroups = async (db: DatabaseExecutor, archetypeIds: string[]) => {
	const groups = new Map<string, IArchetypeGroupRule[]>();
	if (!archetypeIds.length) {
		return groups;
	}
	const rows = await db
		.select({
			archetypeId: archetypeGroups.archetypeId,
			groupId: archetypeGroups.id,
			weight: archetypeGroups.weight,
			required: archetypeGroups.required,
			speciesId: archetypeSpecies.speciesId,
		})
		.from(archetypeGroups)
		.innerJoin(archetypeSpecies, eq(archetypeSpecies.groupId, archetypeGroups.id))
		.where(inArray(archetypeGroups.archetypeId, archetypeIds))
		.orderBy(asc(archetypeGroups.position), asc(archetypeSpecies.speciesId));
	const byId = new Map<string, IArchetypeGroupRule>();
	rows.forEach(({ archetypeId, groupId, weight, required, speciesId }) => {
		const known = byId.get(groupId);
		if (known) {
			known.speciesIds.push(speciesId);
			return;
		}
		const group = { speciesIds: [speciesId], weight, required };
		byId.set(groupId, group);
		groups.set(archetypeId, [...(groups.get(archetypeId) ?? []), group]);
	});
	return groups;
};
