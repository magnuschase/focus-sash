import type { ILimitlessRound } from '../limitless/LimitlessRound.interface';
import type { LimitlessStanding } from '../limitless/limitlessStanding.schema';
import type { IPokedataDates } from './PokedataDates.interface';

/** A tournament's Masters division in the shapes the imports read from Limitless too. */
export interface IPokedataTournament extends IPokedataDates {
	name: string;
	/** Best placing first; `player` is their name with their country, as in the rounds. */
	standings: LimitlessStanding[];
	/** Each player's finished rounds, by their `player` in lower case. */
	rounds: Map<string, ILimitlessRound[]>;
}
