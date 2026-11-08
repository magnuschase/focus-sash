import type { OpponentMemberInput } from '@focus-sash/contracts';
import type { OpponentTeamFormValues } from '@/lib/schemas/matches/opponentTeamForm.schema';

/** A form's Stat Points as the API keeps them: only the stats that have any. */
const toSpread = (evs: OpponentTeamFormValues[number]['evs']) => {
	const entries = Object.entries(evs ?? {}).filter(([, value]) => value > 0);
	return entries.length > 0 ? Object.fromEntries(entries) : null;
};

/** What the API takes of a form's opponent team: the filled slots, in order. */
export const toOpponentTeamInput = (slots: OpponentTeamFormValues): OpponentMemberInput[] =>
	slots.flatMap(({ mon, item, ability, nature, evs, moves }) =>
		mon
			? [
					{
						speciesId: mon.speciesId,
						item: item || null,
						ability: ability || null,
						nature: nature || null,
						evs: toSpread(evs),
						moves: moves.filter(Boolean),
					},
				]
			: []
	);
