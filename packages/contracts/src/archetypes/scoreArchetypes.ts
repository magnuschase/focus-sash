import type { IArchetypeRule } from './ArchetypeRule.interface';

/**
 * Business rule 7: the archetypes an opponent team fits. A team scores the weights of the
 * archetype's Pokémon it has (the same species, or a form of the same base species: team preview
 * hides some forms) and fits when the score reaches the archetype's threshold.
 */
export const scoreArchetypes = (
	six: string[],
	archetypes: IArchetypeRule[],
	baseOf: (speciesId: string) => string
): Array<{ archetypeId: string; score: number }> => {
	const has = (speciesId: string) =>
		six.includes(speciesId) || six.some((member) => baseOf(member) === baseOf(speciesId));
	return archetypes.flatMap((archetype) => {
		const score = archetype.species
			.filter(({ speciesId }) => has(speciesId))
			.reduce((total, { weight }) => total + weight, 0);
		return score >= archetype.tagThreshold ? [{ archetypeId: archetype.id, score }] : [];
	});
};
