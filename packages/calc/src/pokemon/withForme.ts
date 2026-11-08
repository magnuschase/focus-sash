import { POKEDEX } from '../dex/POKEDEX';
import { ABILITIES } from '../dex/ABILITIES';
import type { ICalcPokemon } from '../model/CalcPokemon.interface';
import { computeMaxHp } from '../stats/computeMaxHp';
import { lockedItemOf } from './lockedItemOf';
import { withAbility } from './withAbility';

/** The Pokémon in another forme: typing, stats and ability follow, and it keeps the HP it lost. */
export const withForme = (pokemon: ICalcPokemon, forme: string): ICalcPokemon => {
	const entry = POKEDEX[forme];
	if (!entry) {
		return pokemon;
	}
	const hpBefore = computeMaxHp(pokemon.base.hp, pokemon.sps.hp);
	const hpAfter = computeMaxHp(entry.bs.hp, pokemon.sps.hp);
	const isBaseForme = POKEDEX[pokemon.species]?.formes?.[0] === forme;
	const formeAbility = entry.ab !== undefined && ABILITIES.includes(entry.ab) ? entry.ab : '';
	const changed: ICalcPokemon = {
		...pokemon,
		forme,
		type1: entry.t1,
		type2: entry.t2 ?? '',
		weight: entry.w,
		base: entry.bs,
		currentHp: Math.max(0, pokemon.currentHp + hpAfter - hpBefore),
	};
	const withLockedItem = { ...changed, item: lockedItemOf(changed) ?? changed.item };
	return withAbility(withLockedItem, isBaseForme ? pokemon.baseAbility : formeAbility);
};
