import type { Team } from '@focus-sash/contracts';
import type { CalcMember } from '@/lib/calc/CalcMember.type';

/** A match to run calcs for, instead of the active team and the saved opponent slots. */
export interface ICalculatorMatch {
	team: Team | null | undefined;
	opponentMembers: CalcMember[];
	/** Who starts on each side, by position in those lists. */
	firstLeft: number;
	firstRight: number;
}
