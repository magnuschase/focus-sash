import type { OpponentMemberInput } from '@focus-sash/contracts';
import type { OpponentTeamFormValues } from '@/lib/schemas/matches/opponentTeamForm.schema';

/** What the API takes of a form's opponent team: the filled slots, in order. */
export const toOpponentTeamInput = (slots: OpponentTeamFormValues): OpponentMemberInput[] =>
	slots.flatMap(({ mon, item, ability, nature, moves }) =>
		mon
			? [
					{
						speciesId: mon.speciesId,
						item: item || null,
						ability: ability || null,
						nature: nature || null,
						moves: moves.filter(Boolean),
					},
				]
			: []
	);
