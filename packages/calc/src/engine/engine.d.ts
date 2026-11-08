export interface IEngineDamage {
	damage: number[] | number[][];
	description: unknown;
	[key: string]: unknown;
}

export const setCheckedIds: (ids: string[]) => void;
export const CALCULATE_ALL_MOVES_SV: (
	p1: unknown,
	p2: unknown,
	field: unknown
) => [IEngineDamage[], IEngineDamage[]];
export const getKOChanceText: (
	damage: IEngineDamage['damage'],
	move: unknown,
	defender: unknown,
	side: unknown,
	hasBadDreams: boolean,
	isItemless: boolean
) => string;
export const calcMinMaxDamage: (damage: IEngineDamage['damage'], hits: number) => [number, number];
export const userHPResultText: (
	move: unknown,
	user: unknown,
	target: unknown,
	minDamage: number,
	maxDamage: number,
	isLeechSeed: boolean
) => string;
export const setHasTypeFunc: (...types: string[]) => boolean;
export class Side {
	constructor(...fields: unknown[]);
}
