/** Lower case without accents, so "Pokémon" is found as "pokemon". */
const folded = (text: string) => text.normalize('NFKD').replace(/\p{M}/gu, '').toLowerCase();

/** Whether a name holds every word of a search, in any order and case. */
export const nameMatches = (name: string, search: string) => {
	const haystack = folded(name);
	return folded(search)
		.split(/\s+/)
		.filter(Boolean)
		.every((word) => haystack.includes(word));
};
