import type { BattleStat } from '../model/BattleStat.type';
import type { IEngineMove } from './IEngineMove.interface';

/** A Pokémon as the engine takes it (and changes it). */
export interface IEnginePokemon {
	name: string;
	ability: string;
	item: string;
	maxHP: number;
	curHP: number;
	stats: Partial<Record<BattleStat, number>>;
	moves: IEngineMove[];
	[key: string]: unknown;
}
