import { z } from 'zod';

/** replay.pokemonshowdown.com/search.json: newest first, at most 51 entries (51 means "more pages"). */
export const ShowdownReplaySearchSchema = z.array(
	z.object({
		id: z.string(),
		format: z.string(),
		players: z.array(z.string()),
		uploadtime: z.number().int(),
		rating: z.number().int().nullish(),
	})
);

export type ShowdownReplaySearchResult = z.infer<typeof ShowdownReplaySearchSchema>[number];
