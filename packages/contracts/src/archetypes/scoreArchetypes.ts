import type { IArchetypeRule } from './ArchetypeRule.interface';

/**
 * Business rule 7: the archetypes an opponent team fits. The archetype's Pokémon come in rows of
 * Pokémon doing the same job; a team scores the weight of every row it has a Pokémon of (the same
 * species, or a form of the same base species: team preview hides some forms), once per row. It
 * fits when it has a Pokémon of every required row and the score reaches the archetype's threshold.
 */
export const scoreArchetypes = (
	six: string[],
	archetypes: IArchetypeRule[],
	baseOf: (speciesId: string) => string
): Array<{ archetypeId: string; score: number }> => {
	const bases = new Set(six.map(baseOf));
	const has = (speciesId: string) => six.includes(speciesId) || bases.has(baseOf(speciesId));
	return archetypes.flatMap((archetype) => {
		const met = archetype.groups.filter((group) => group.speciesIds.some(has));
		if (archetype.groups.some((group) => group.required && !met.includes(group))) {
			return [];
		}
		const score = met.reduce((total, { weight }) => total + weight, 0);
		return score >= archetype.tagThreshold ? [{ archetypeId: archetype.id, score }] : [];
	});
};
