import { Teams } from '@pkmn/sets';
import { PasteParseError } from './PasteParseError';

const NO_EVS = { hp: 0, atk: 0, def: 0, spa: 0, spd: 0, spe: 0 };
const MAX_IVS = { hp: 31, atk: 31, def: 31, spa: 31, spd: 31, spe: 31 };

/**
 * The paste as an open team sheet, what an opponent may see of it: every Pokémon keeps its item,
 * ability, level, nature (its stat alignment, which Champions shows) and moves, and loses its Stat
 * Points (EVs) and IVs. It comes back in Showdown's export format.
 */
export const toOpenTeamSheet = (text: string): string => {
	const team = Teams.importTeam(text);
	if (!team?.team.length) {
		throw new PasteParseError('The paste has no Pokémon');
	}
	team.team.forEach((set) => {
		// The export leaves out the line of an empty spread and of perfect IVs.
		Object.assign(set, { evs: { ...NO_EVS }, ivs: { ...MAX_IVS } });
	});
	return team.export();
};
