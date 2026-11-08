import type { ICalcPokemon } from '../model/CalcPokemon.interface';
import { computeMaxHp } from '../stats/computeMaxHp';

export const maxHpOf = ({ base, sps }: Pick<ICalcPokemon, 'base' | 'sps'>) =>
	computeMaxHp(base.hp, sps.hp);
