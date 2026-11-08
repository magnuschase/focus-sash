import type { IMoveData } from '../model/MoveData.interface';

/** A move as the engine takes it. */
export interface IEngineMove extends IMoveData {
	name: string;
	isCrit: boolean;
	isZ: boolean;
	hits: number;
	isDouble: 0 | 1;
	combinePledge: 0;
	timesAffected: number;
	usedOppMoveIndex: number;
	getsStellarBoost: boolean;
	isPlusMove: boolean;
	painMax: boolean;
}
