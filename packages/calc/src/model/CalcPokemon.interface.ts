import type { BattleStat } from './BattleStat.type';
import type { CalcMove } from './CalcMoves.type';
import type { StatName } from './StatName.type';

/** One side of the calculator. */
export interface ICalcPokemon {
	/** The species picked, a key of the dex. */
	species: string;
	/** The forme in play: the species itself, or one of its formes. */
	forme: string;
	type1: string;
	type2: string;
	weight: number;
	base: Record<StatName, number>;
	sps: Record<StatName, number>;
	boosts: Record<BattleStat, number>;
	nature: string;
	ability: string;
	/** The species' own ability, brought back when a mega goes back to its base forme. */
	baseAbility: string;
	abilityOn: boolean;
	supremeOverlord: number;
	rivalryGender: string;
	item: string;
	status: string;
	toxicCounter: number;
	currentHp: number;
	moves: CalcMove;
}
