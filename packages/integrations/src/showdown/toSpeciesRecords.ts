import type { Pokedex } from './pokedex.schema';
import type { ISpeciesRecord } from './SpeciesRecord.interface';
import { toId } from './toId';

/** Fan-made entries that never appear in official play. */
const EXCLUDED_NONSTANDARD = new Set(['CAP', 'Custom']);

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
				isMega: forme?.startsWith('Mega') ?? false,
				abilities: [...new Set(Object.values(entry.abilities ?? {}))],
				isNonstandard: entry.isNonstandard ?? null,
			},
		];
	});
