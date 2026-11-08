import type { StatName } from './StatName.type';

export interface IPokedexEntry {
	t1: string;
	t2?: string;
	bs: Record<StatName, number>;
	w: number;
	ab?: string;
	formes?: string[];
	isAlternateForme?: boolean;
	canEvolve?: boolean;
}
