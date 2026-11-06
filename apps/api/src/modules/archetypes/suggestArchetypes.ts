/** A pair of Pokémon often brought together, with the partners that usually come with it. */
export interface ISuggestedCore {
	core: [string, string];
	partners: string[];
	/** The opponent teams that have the pair. */
	teams: number;
}

/** A pair has to be in this many of the teams, and at least 3, to be suggested. */
const MIN_SHARE = 0.1;
const MIN_TEAMS = 3;
/** A partner comes with the pair in this many of its teams. */
const PARTNER_SHARE = 0.4;
const MAX_PARTNERS = 4;
/** Archetypes that tag this many of a pair's teams already cover it. */
const COVERED_SHARE = 0.8;
/** Two pairs sharing this many of their teams are one kind of team. */
const SAME_TEAMS_SHARE = 0.7;

const shared = (a: Set<number>, b: Set<number>) =>
	[...a].filter((index) => b.has(index)).length / Math.min(a.size, b.size);

/**
 * Archetypes worth adding, from the opponent teams the user met (each its Pokémon, by base
 * species): the pairs that come together most often and mostly only together, each with its usual
 * partners. A pair the
 * existing archetypes mostly tag already is left out, and so is one met in the same teams as a pair
 * suggested before it.
 */
export const suggestArchetypes = (
	teams: string[][],
	isTagged: (team: string[]) => boolean,
	limit = 5
): ISuggestedCore[] => {
	const usable = teams.map((team) => [...new Set(team)].sort());
	const minTeams = Math.max(MIN_TEAMS, Math.ceil(usable.length * MIN_SHARE));
	const seen = new Map<string, number>();
	usable.forEach((team) =>
		team.forEach((speciesId) => seen.set(speciesId, (seen.get(speciesId) ?? 0) + 1))
	);
	const pairs = new Map<string, number>();
	usable.forEach((team) =>
		team.forEach((first, index) =>
			team.slice(index + 1).forEach((second) => {
				const key = `${first}|${second}`;
				pairs.set(key, (pairs.get(key) ?? 0) + 1);
			})
		)
	);
	// How often a pair comes, weighed by how much its two come only together: Incineroar goes with
	// every team, so a pair with it says little about a kind of team.
	const scoreOf = (key: string, count: number) => {
		const [first = '', second = ''] = key.split('|');
		return (count * count) / ((seen.get(first) ?? 0) + (seen.get(second) ?? 0) - count);
	};
	const candidates = [...pairs]
		.filter(([, count]) => count >= minTeams)
		.sort(
			([keyA, a], [keyB, b]) => scoreOf(keyB, b) - scoreOf(keyA, a) || keyA.localeCompare(keyB)
		);

	const chosen: Array<ISuggestedCore & { indexes: Set<number> }> = [];
	candidates.forEach(([key]) => {
		const [first = '', second = ''] = key.split('|');
		const withPair = usable.flatMap((team, index) =>
			team.includes(first) && team.includes(second) ? [{ team, index }] : []
		);
		const tagged = withPair.filter(({ team }) => isTagged(team)).length;
		const indexes = new Set(withPair.map(({ index }) => index));
		if (
			chosen.length >= limit ||
			tagged / withPair.length >= COVERED_SHARE ||
			chosen.some((suggestion) => shared(suggestion.indexes, indexes) >= SAME_TEAMS_SHARE)
		) {
			return;
		}
		const partners = new Map<string, number>();
		withPair.forEach(({ team }) =>
			team
				.filter((speciesId) => speciesId !== first && speciesId !== second)
				.forEach((speciesId) => partners.set(speciesId, (partners.get(speciesId) ?? 0) + 1))
		);
		chosen.push({
			core: [first, second],
			partners: [...partners]
				.filter(([, count]) => count / withPair.length >= PARTNER_SHARE)
				.sort(([idA, a], [idB, b]) => b - a || idA.localeCompare(idB))
				.slice(0, MAX_PARTNERS)
				.map(([speciesId]) => speciesId),
			teams: withPair.length,
			indexes,
		});
	});
	return chosen.map(({ indexes: _indexes, ...suggestion }) => suggestion);
};
