import type { IArchetypeRule } from './ArchetypeRule.interface';
import type { IMegaDex } from './MegaDex.interface';
import type { IScoredTeam } from './ScoredTeam.interface';

/** Species whose form team preview hides ("Urshifu-*"): a team may only show their base species. */
const HIDDEN_AT_TEAM_PREVIEW = new Set([
	'arceus',
	'dudunsparce',
	'gourgeist',
	'pumpkaboo',
	'silvally',
	'urshifu',
	'xerneas',
	'zacian',
	'zamazenta',
]);

/**
 * Business rule 7: the archetypes an opponent team fits. The archetype's Pokémon come in rows of
 * Pokémon doing the same job; a team scores the weight of every row it has a Pokémon of, once per
 * row. A Pokémon counts for the same species, or for a form that only looks different or changes
 * in battle (Maushold-Four for Maushold), but not for a form with other types or abilities
 * (Ninetales-Alola is no Ninetales). A species whose form team preview hides counts for any of its
 * forms; a Mega form only when the team showed it (findShownMegas), and a Mega form the team has
 * for its base species. The team fits when it has a Pokémon of every required row and the score
 * reaches the archetype's threshold.
 */
export const scoreArchetypes = (
	{ six, megas }: IScoredTeam,
	archetypes: IArchetypeRule[],
	{ baseOf, isMega, sameAs }: Pick<IMegaDex, 'baseOf' | 'isMega' | 'sameAs'>
): Array<{ archetypeId: string; score: number }> => {
	const kinds = new Set(
		six.map((speciesId) => (isMega(speciesId) ? baseOf(speciesId) : sameAs(speciesId)))
	);
	const has = (speciesId: string) => {
		if (isMega(speciesId)) {
			return megas.includes(speciesId);
		}
		const base = baseOf(speciesId);
		return kinds.has(sameAs(speciesId)) || (HIDDEN_AT_TEAM_PREVIEW.has(base) && six.includes(base));
	};
	return archetypes.flatMap((archetype) => {
		const met = archetype.groups.filter((group) => group.speciesIds.some(has));
		if (archetype.groups.some((group) => group.required && !met.includes(group))) {
			return [];
		}
		const score = met.reduce((total, { weight }) => total + weight, 0);
		return score >= archetype.tagThreshold ? [{ archetypeId: archetype.id, score }] : [];
	});
};
