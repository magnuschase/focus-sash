import { z } from 'zod';

export const MAX_REPLAYS_PER_IMPORT = 50;

export const ImportShowdownReplaysSchema = z.object({
	/** Team the games are filed under. */
	teamId: z.uuid(),
	/** replay.pokemonshowdown.com links (private ones with their password) or bare replay ids. */
	urls: z.array(z.string().trim().min(1).max(300)).min(1).max(MAX_REPLAYS_PER_IMPORT),
});

export type ImportShowdownReplays = z.infer<typeof ImportShowdownReplaysSchema>;
