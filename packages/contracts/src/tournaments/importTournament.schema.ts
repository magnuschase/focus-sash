import { z } from 'zod';

/** Imports the user's rounds of a tournament on Limitless or Pokedata. */
export const ImportTournamentSchema = z.object({
	/** Its Limitless link (any of its pages) or id, or its Pokedata link. */
	tournament: z.string().trim().min(1).max(300),
	/** The team the rounds are filed under; without it, the team whose six the user played. */
	teamId: z.uuid().optional(),
	/** The user's username or name in it; without it, one of their Limitless or RK9 names. */
	player: z.string().trim().min(1).max(100).optional(),
	/** Imports new rounds every few minutes while it runs. */
	follow: z.boolean().default(false),
});

export type ImportTournament = z.infer<typeof ImportTournamentSchema>;
