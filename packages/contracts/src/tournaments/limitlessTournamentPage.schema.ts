import { z } from 'zod';

/** A Limitless tournament found there, and the user's import of it when they have one. */
export const LimitlessTournamentResultSchema = z.object({
	externalId: z.string(),
	name: z.string(),
	url: z.string(),
	startsAt: z.iso.datetime(),
	players: z.number().int(),
	/** Set up by hand on Limitless, which does not say its regulation then. */
	custom: z.boolean(),
	/** The user's tournament once they imported it. */
	tournamentId: z.uuid().nullable(),
});

/**
 * A page of Limitless's list. Limitless gives no total, so the page says whether another follows.
 */
export const LimitlessTournamentPageSchema = z.object({
	items: z.array(LimitlessTournamentResultSchema),
	page: z.number().int(),
	pageSize: z.number().int(),
	hasMore: z.boolean(),
});

export type LimitlessTournamentResult = z.infer<typeof LimitlessTournamentResultSchema>;
export type LimitlessTournamentPage = z.infer<typeof LimitlessTournamentPageSchema>;
