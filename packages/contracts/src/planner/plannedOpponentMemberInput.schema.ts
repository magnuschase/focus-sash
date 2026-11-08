import { z } from 'zod';
import { OpponentMemberInputSchema } from '../matches/opponentMemberInput.schema';
import { StatSpreadSchema } from '../teams/statSpread.schema';

/** A Pokémon of a planned opponent: what a match notes of it, and its stat spread when known. */
export const PlannedOpponentMemberInputSchema = OpponentMemberInputSchema.extend({
	/** In Champions, its Stat Points. */
	evs: StatSpreadSchema.nullable().default(null),
});

export type PlannedOpponentMemberInput = z.infer<typeof PlannedOpponentMemberInputSchema>;
