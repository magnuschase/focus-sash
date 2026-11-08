import { z } from 'zod';
import { StatSpreadSchema } from '../teams/statSpread.schema';

/** One Pokémon of the opponent's six, with what is known of its set. */
export const OpponentMemberInputSchema = z.object({
	speciesId: z.string().trim().min(1).max(60),
	item: z.string().trim().min(1).max(60).nullable().default(null),
	ability: z.string().trim().min(1).max(60).nullable().default(null),
	/** Stat alignment, e.g. "Adamant". */
	nature: z.string().trim().min(1).max(30).nullable().default(null),
	/** In Champions, its Stat Points. */
	evs: StatSpreadSchema.nullable().default(null),
	moves: z.array(z.string().trim().min(1).max(40)).max(4).default([]),
});

export type OpponentMemberInput = z.infer<typeof OpponentMemberInputSchema>;
