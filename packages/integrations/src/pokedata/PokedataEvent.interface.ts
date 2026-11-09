import type { IPokedataDates } from './PokedataDates.interface';

/** A VGC tournament on Pokedata's list. */
export interface IPokedataEvent extends IPokedataDates {
	id: string;
	name: string;
}
