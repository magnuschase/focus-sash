import type { Pokedex, PokedexEntry } from './pokedex.schema';
import type { ISpeciesRecord } from './SpeciesRecord.interface';
import { toId } from './toId';

/** Fan-made entries that never appear in official play. */
const EXCLUDED_NONSTANDARD = new Set(['CAP', 'Custom']);

/** "Mega", "Mega-X", and the forms of new Megas like "F-Mega" (Meowstic) or "Droopy-Mega". */
const MEGA_FORME = /(?:^|-)Mega(?:-|$)/;

/** The species a form only taken in battle is out of battle; Megas say so only when it is a form. */
const outOfBattleOf = (entry: PokedexEntry, baseSpecies: string, isMega: boolean) => {
	const [changesFrom] = [entry.battleOnly ?? []].flat();
	if (changesFrom) {
		return toId(changesFrom);
	}
	return isMega ? toId(baseSpecies) : null;
};

/** What a Pokémon can do apart from its stats: its types and abilities, in any order. */
const traitsOf = (entry: PokedexEntry) =>
	[[...(entry.types ?? [])].sort(), [...Object.values(entry.abilities ?? {})].sort()].join('/');

/**
 * Maps Showdown's pokedex to species records. Keeps "Past"/"Future" entries on purpose: Pokémon
 * Champions brings back megas (and adds new ones) that the Scarlet/Violet dex marks as non-standard.
 */
export const toSpeciesRecords = (pokedex: Pokedex): ISpeciesRecord[] =>
	Object.entries(pokedex).flatMap(([id, entry]) => {
		if (!entry.num || entry.num <= 0 || !entry.types?.length) {
			return [];
		}
		if (entry.isNonstandard && EXCLUDED_NONSTANDARD.has(entry.isNonstandard)) {
			return [];
		}

		const baseSpecies = entry.baseSpecies ?? entry.name;
		const forme = entry.forme ?? null;
		const isMega = forme !== null && MEGA_FORME.test(forme);
		const base = pokedex[toId(baseSpecies)];
		return [
			{
				id,
				num: entry.num,
				name: entry.name,
				baseSpecies,
				forme,
				types: entry.types,
				// Same rule as Showdown's client: "<base>-<forme>" (e.g. urshifu-rapidstrike, charizard-megax).
				spriteId: forme ? `${toId(baseSpecies)}-${toId(forme)}` : id,
				isMega,
				sameAs:
					!isMega && base && base !== entry && traitsOf(base) === traitsOf(entry)
						? toId(baseSpecies)
						: id,
				outOfBattle: outOfBattleOf(entry, baseSpecies, isMega),
				abilities: [...new Set(Object.values(entry.abilities ?? {}))],
				isNonstandard: entry.isNonstandard ?? null,
			},
		];
	});
