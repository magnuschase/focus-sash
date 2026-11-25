import type { OpponentTeamFormValues } from '@/lib/schemas/matches/opponentTeamForm.schema';
import { toOpponentTeamInput } from '@/lib/toOpponentTeamInput';

/** Each Pokémon with what is known of its set, the same however the team or its moves are ordered. */
const keysOf = (slots: OpponentTeamFormValues) =>
	toOpponentTeamInput(slots)
		.map(({ speciesId, item, ability, nature, evs, moves }) =>
			JSON.stringify([
				speciesId,
				item,
				ability,
				nature,
				Object.entries(evs ?? {}).sort(),
				[...moves].sort(),
			])
		)
		.sort();

/** Whether two opponent teams hold the same Pokémon with the same sets, e.g. a form and a paste. */
export const isSameOpponentTeam = (a: OpponentTeamFormValues, b: OpponentTeamFormValues) => {
	const [first, second] = [keysOf(a), keysOf(b)];
	return first.length === second.length && first.every((key, index) => key === second[index]);
};
