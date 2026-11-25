import { Teams } from '@pkmn/sets';
import type { IPasteSetChange } from './PasteSetChange.interface';
import { PasteParseError } from './PasteParseError';

const NO_EVS = { hp: 0, atk: 0, def: 0, spa: 0, spd: 0, spe: 0 };

/**
 * The paste with the nature or spread of one Pokémon changed; `slot` counts from 1, as
 * parseTeamPaste numbers them. It comes back in Showdown's export format: the other sets keep
 * everything they had, though their lines may be laid out differently.
 */
export const rewritePasteSet = (text: string, slot: number, change: IPasteSetChange): string => {
	const team = Teams.importTeam(text);
	const set = team?.team[slot - 1];
	if (!team || !set) {
		throw new PasteParseError(`The paste has no Pokémon #${slot}`);
	}
	if (change.nature !== undefined) {
		// An empty nature leaves the line out.
		set.nature = change.nature ?? '';
	}
	if (change.evs !== undefined) {
		set.evs = { ...NO_EVS, ...change.evs };
	}
	return team.export();
};
