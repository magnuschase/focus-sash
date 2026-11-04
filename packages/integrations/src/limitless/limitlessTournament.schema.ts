import { z } from 'zod';

/** A tournament in Limitless's list (`GET /tournaments`). */
export const LimitlessTournamentSchema = z.object({
	id: z.string().min(1),
	game: z.string(),
	/** e.g. "M-C"; "CUSTOM" for house rules. */
	format: z.string().nullable().optional().default(null),
	name: z.string(),
	/** The start the organizer scheduled. */
	date: z.iso.datetime({ offset: true }),
	players: z.number().int().nonnegative(),
});

export const LimitlessTournamentListSchema = z.array(LimitlessTournamentSchema);

export type LimitlessTournament = z.infer<typeof LimitlessTournamentSchema>;
