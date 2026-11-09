import { z } from 'zod';

/** An official tournament on Pokedata, and the user's import of it when they have one. */
export const PokedataTournamentResultSchema = z.object({
	externalId: z.string(),
	name: z.string(),
	url: z.string(),
	startsAt: z.iso.datetime(),
	/** The user's tournament once they imported it. */
	tournamentId: z.uuid().nullable(),
});

/** A page of Pokedata's list, newest first. */
export const PokedataTournamentPageSchema = z.object({
	items: z.array(PokedataTournamentResultSchema),
	page: z.number().int(),
	pageSize: z.number().int(),
	hasMore: z.boolean(),
});

export type PokedataTournamentResult = z.infer<typeof PokedataTournamentResultSchema>;
export type PokedataTournamentPage = z.infer<typeof PokedataTournamentPageSchema>;
