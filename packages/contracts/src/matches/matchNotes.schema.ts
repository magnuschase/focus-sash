import { z } from 'zod';
import { GameInputSchema } from './gameInput.schema';
import { OpponentMemberInputSchema } from './opponentMemberInput.schema';

/** Everything the user notes about a match: the opponent, their six and the games in order. */
export const MatchNotesSchema = z.object({
	opponentName: z.string().trim().min(1).max(100),
	/** e.g. "Swiss R3"; null for ladder games. */
	roundLabel: z.string().trim().min(1).max(40).nullable().default(null),
	bestOf: z.union([z.literal(1), z.literal(3)]),
	playedAt: z.iso.datetime(),
	notes: z.string().max(20_000).default(''),
	/** In team preview order; empty when not noted. */
	opponentTeam: z.array(OpponentMemberInputSchema).max(6).default([]),
	games: z.array(GameInputSchema).min(1).max(3),
});

export type MatchNotes = z.infer<typeof MatchNotesSchema>;
