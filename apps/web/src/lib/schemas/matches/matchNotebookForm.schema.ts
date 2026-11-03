import { z } from 'zod';

/** The result toggle's value for a game still being played. */
export const NOT_FINISHED = 'NONE';

/** A Pokémon as the form shows it. */
const MonSchema = z.object({
	speciesId: z.string(),
	name: z.string(),
	spriteId: z.string().nullable(),
});

const PickSchema = z.object({
	speciesId: z.string(),
	megaEvolved: z.boolean(),
	megaTurn: z.number().int().min(1).max(99).nullable(),
});

const PicksSchema = z
	.array(PickSchema)
	.max(4)
	.refine((picks) => picks.length !== 1, 'Pick both leads');

/**
 * The notebook form: six fixed slots for the opponent's team and one to three games. The API
 * checks the picks and the set again (`INVALID_PICKS`, `SET_ALREADY_DECIDED`).
 */
export const MatchNotebookFormSchema = z.object({
	opponentName: z.string().trim().min(1, "Enter the opponent's name").max(100),
	roundLabel: z.string().trim().max(40, 'At most 40 characters'),
	bestOf: z.enum(['1', '3']),
	/** As a `datetime-local` input gives it, e.g. "2026-11-03T14:30". */
	playedAt: z.string().min(1, 'When was it played?'),
	notes: z.string().max(20_000),
	opponentTeam: z
		.array(
			z.object({
				mon: MonSchema.nullable(),
				item: z.string().trim().max(60),
				ability: z.string().trim().max(60),
				nature: z.string().trim().max(30),
				moves: z.array(z.string()).max(4, 'At most four moves'),
			})
		)
		.length(6),
	games: z
		.array(
			z.object({
				/** The stored game an edit keeps; none for a new one. */
				id: z.string().optional(),
				result: z.enum(['WIN', 'LOSS', 'TIE', NOT_FINISHED]),
				notes: z.string().max(10_000),
				picks: PicksSchema,
				opponentPicks: PicksSchema,
			})
		)
		.min(1)
		.max(3),
});

export type MatchNotebookFormValues = z.infer<typeof MatchNotebookFormSchema>;
