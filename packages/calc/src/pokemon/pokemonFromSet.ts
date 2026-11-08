import { ABILITIES } from '../dex/ABILITIES';
import { ITEMS } from '../dex/ITEMS';
import { NATURES } from '../dex/NATURES';
import { NO_MOVE } from '../dex/NO_MOVE';
import { POKEDEX } from '../dex/POKEDEX';
import { STAT_NAMES } from '../dex/STAT_NAMES';
import type { CalcMove } from '../model/CalcMoves.type';
import type { ICalcPokemon } from '../model/CalcPokemon.interface';
import type { ICalcSet } from '../model/CalcSet.interface';
import type { StatName } from '../model/StatName.type';
import { computeMaxHp } from '../stats/computeMaxHp';
import { abilityToggleDefault } from './abilityToggleDefault';
import { createMove } from './createMove';
import { defaultFormeOf } from './defaultFormeOf';
import { withForme } from './withForme';

/** A Pokémon of a species with a set, or blank; what the format does not have is left out. */
export const pokemonFromSet = (species: string, set: ICalcSet | null): ICalcPokemon => {
	const entry = POKEDEX[species];
	if (!entry) {
		throw new Error(`Unknown species: ${species}`);
	}
	const sps = Object.fromEntries(STAT_NAMES.map((stat) => [stat, set?.sps?.[stat] ?? 0])) as Record<
		StatName,
		number
	>;
	const wanted = set?.ability ?? '';
	const ability = ABILITIES.includes(wanted) ? wanted : (entry.ab ?? '');
	const item = ITEMS.includes(set?.item ?? '') ? (set?.item ?? '') : '';
	const pokemon: ICalcPokemon = {
		species,
		forme: species,
		type1: entry.t1,
		type2: entry.t2 ?? '',
		weight: entry.w,
		base: entry.bs,
		sps,
		boosts: { at: 0, df: 0, sa: 0, sd: 0, sp: 0 },
		nature: set?.nature !== undefined && set.nature in NATURES ? set.nature : 'Serious',
		ability,
		baseAbility: ability,
		abilityOn: abilityToggleDefault(ability) ?? false,
		supremeOverlord: 0,
		rivalryGender: '',
		item,
		status: 'Healthy',
		toxicCounter: 1,
		currentHp: computeMaxHp(entry.bs.hp, sps.hp),
		moves: [0, 1, 2, 3].map((slot) =>
			createMove(set?.moves?.[slot] ?? NO_MOVE, ability, item)
		) as CalcMove,
	};
	const forme = defaultFormeOf(species, set);
	return forme === species ? pokemon : withForme(pokemon, forme);
};
