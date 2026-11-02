import { Teams } from '@pkmn/sets';
import { toId } from '../showdown/toId';
import type { IParsedTeamMember } from './ParsedTeamMember.interface';
import { PasteParseError } from './PasteParseError';
import type { StatName, StatSpread } from './StatSpread.type';

export const MAX_TEAM_SIZE = 6;
const MAX_MOVES = 4;
const DEFAULT_EV = 0;
const DEFAULT_IV = 31;

/** Keeps only the stats that differ from the default (the parser fills every stat in). */
const toSpread = (stats: Partial<Record<StatName, number>> | undefined, defaultValue: number) => {
	if (!stats) {
		return null;
	}
	const entries = Object.entries(stats).filter(([, value]) => value !== defaultValue);
	return entries.length ? (Object.fromEntries(entries) as StatSpread) : null;
};

const orNull = (value: string | undefined) => (value?.trim() ? value.trim() : null);

/**
 * Parses a team in Showdown export format (what pokepast.es and the Showdown teambuilder use).
 * Throws PasteParseError for an empty paste, more than six Pokémon or a set without a species.
 */
export const parseTeamPaste = (text: string): IParsedTeamMember[] => {
	if (!text.trim()) {
		throw new PasteParseError('The paste is empty');
	}

	const sets = Teams.importTeam(text)?.team ?? [];
	if (sets.length === 0) {
		throw new PasteParseError('No Pokémon found in the paste');
	}
	if (sets.length > MAX_TEAM_SIZE) {
		throw new PasteParseError(`A team has at most ${MAX_TEAM_SIZE} Pokémon (found ${sets.length})`);
	}

	return sets.map((set, index) => {
		const speciesName = set.species?.trim();
		if (!speciesName) {
			throw new PasteParseError(`Pokémon #${index + 1} has no species`);
		}
		return {
			slot: index + 1,
			speciesName,
			speciesId: toId(speciesName),
			nickname: set.name && set.name !== speciesName ? set.name : null,
			item: orNull(set.item),
			ability: orNull(set.ability),
			nature: orNull(set.nature),
			evs: toSpread(set.evs, DEFAULT_EV),
			ivs: toSpread(set.ivs, DEFAULT_IV),
			moves: (set.moves ?? []).filter((move) => move.trim()).slice(0, MAX_MOVES),
		};
	});
};
