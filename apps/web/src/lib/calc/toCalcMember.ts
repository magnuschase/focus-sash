import type { OpponentTeamFormValues } from '@/lib/schemas/matches/opponentTeamForm.schema';
import type { CalcMember } from './CalcMember.type';

type FilledSlot = OpponentTeamFormValues[number] & {
	mon: NonNullable<OpponentTeamFormValues[number]['mon']>;
};

/** A slot of the notebook's opponent team on the calculator; a team sheet has no Stat Points. */
export const toCalcMember = ({ mon, item, ability, nature, moves }: FilledSlot): CalcMember => ({
	species: { name: mon.name, spriteId: mon.spriteId ?? mon.speciesId },
	evs: null,
	item: item || null,
	ability: ability || null,
	nature: nature || null,
	moves: moves.filter(Boolean),
});
