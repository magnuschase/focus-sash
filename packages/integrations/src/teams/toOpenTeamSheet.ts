import { Teams } from '@pkmn/sets';
import { PasteParseError } from './PasteParseError';

const NO_EVS = { hp: 0, atk: 0, def: 0, spa: 0, spd: 0, spe: 0 };
const MAX_IVS = { hp: 31, atk: 31, def: 31, spa: 31, spd: 31, spe: 31 };

/**
 * The paste as an open team sheet, what an opponent may see of it: every Pokémon keeps its item,
 * ability, level and moves, and loses its nature, Stat Points (EVs) and IVs. It comes back in
 * Showdown's export format.
 */
export const toOpenTeamSheet = (text: string): string => {
	const team = Teams.importTeam(text);
	if (!team?.team.length) {
		throw new PasteParseError('The paste has no Pokémon');
	}
	team.team.forEach((set) => {
		// Empty lines are left out of the export.
		Object.assign(set, { nature: '', evs: { ...NO_EVS }, ivs: { ...MAX_IVS } });
	});
	return team.export();
};
