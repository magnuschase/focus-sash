import { toStatPoints } from '@focus-sash/calc';
import type { StatSpreadValues, StatsMon } from '@focus-sash/contracts';
import type { OpponentTeamFormValues } from '@/lib/schemas/matches/opponentTeamForm.schema';

const SLOTS = 6;
const MOVES = 4;

interface IKnownMember {
	mon: StatsMon;
	item: string | null;
	ability: string | null;
	nature: string | null;
	evs?: StatSpreadValues | null;
	moves: string[];
}

/** The six slots of a form from the members known, in order; the rest stay empty. */
export const toOpponentTeamValues = (members: IKnownMember[] = []): OpponentTeamFormValues =>
	Array.from({ length: SLOTS }, (_, slot) => {
		const member = members[slot];
		return {
			mon: member ? member.mon : null,
			item: member?.item ?? '',
			ability: member?.ability ?? '',
			nature: member?.nature ?? '',
			evs: toStatPoints(member?.evs),
			moves: Array.from({ length: MOVES }, (__, index) => member?.moves[index] ?? ''),
		};
	});
