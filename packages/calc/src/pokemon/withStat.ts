import type { ICalcPokemon } from '../model/CalcPokemon.interface';
import type { StatName } from '../model/StatName.type';
import { maxHpOf } from './maxHpOf';

/** The Pokémon with another base stat or Stat Points; a change of HP keeps its share of HP left. */
export const withStat = (
	pokemon: ICalcPokemon,
	kind: 'base' | 'sps',
	stat: StatName,
	value: number
): ICalcPokemon => {
	const changed = { ...pokemon, [kind]: { ...pokemon[kind], [stat]: value } };
	if (stat !== 'hp') {
		return changed;
	}
	const percent = Math.floor((100 * pokemon.currentHp) / maxHpOf(pokemon));
	return { ...changed, currentHp: Math.ceil((percent * maxHpOf(changed)) / 100) };
};
