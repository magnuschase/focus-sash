import { Sets } from '@pkmn/sets';
import type { IExportedSet } from './ExportedSet.interface';

const NO_EVS = { hp: 0, atk: 0, def: 0, spa: 0, spd: 0, spe: 0 };
const MAX_IVS = { hp: 31, atk: 31, def: 31, spa: 31, spd: 31, spe: 31 };

/**
 * A team in Showdown's export format, to paste into its teambuilder or pokepast.es: at level 50,
 * as VGC is played, and with only what is known of each set (an unknown item, say, has no line).
 */
export const exportShowdownTeam = (sets: IExportedSet[]): string =>
	sets
		.map((set) =>
			Sets.exportSet({
				name: '',
				species: set.species,
				item: set.item ?? '',
				ability: set.ability ?? '',
				nature: set.nature ?? '',
				gender: '',
				level: 50,
				evs: { ...NO_EVS, ...set.evs },
				ivs: { ...MAX_IVS },
				moves: set.moves.filter(Boolean),
			})
		)
		.join('')
		// Showdown ends each line with two spaces; a copy reads better without them.
		.replace(/ +$/gm, '')
		.trim();
