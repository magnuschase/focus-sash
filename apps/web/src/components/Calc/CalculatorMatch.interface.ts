import type { Team } from '@focus-sash/contracts';
import type { CalcMember } from '@/lib/calc/CalcMember.type';

/** A team and an opposing team to run calcs for, instead of the active team and the saved slots. */
export interface ICalculatorMatch {
	team: Team | null | undefined;
	opponentMembers: CalcMember[];
	/** The species of the team to start from; its first Pokémon without one. */
	firstLeftId?: string | undefined;
	/** Where in `opponentMembers` to start. */
	firstRight: number;
}
