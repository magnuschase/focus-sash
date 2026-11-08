import { MOVES } from '../dex/MOVES';
import { NO_MOVE } from '../dex/NO_MOVE';
import type { ICalcMove } from '../model/CalcMove.interface';
import { defaultHits } from './defaultHits';

/** A move as the data has it, for a Pokémon with that ability and item. */
export const createMove = (name: string, ability: string, item: string): ICalcMove => {
	const known = name in MOVES ? name : NO_MOVE;
	const data = MOVES[known];
	return {
		name: known,
		bp: data?.bp ?? 0,
		type: data?.type ?? 'Normal',
		category: data?.category ?? 'Status',
		isCrit: data?.alwaysCrit === true,
		hits: defaultHits(data?.hitRange, ability, item),
		isDouble: false,
		timesAffected: 0,
		usedOppMoveIndex: 0,
	};
};
