import { z } from 'zod';

/** A Pokémon in team statistics. */
export const StatsMonSchema = z.object({
	speciesId: z.string(),
	name: z.string(),
	spriteId: z.string().nullable(),
});

export type StatsMon = z.infer<typeof StatsMonSchema>;
