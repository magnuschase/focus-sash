import { z } from 'zod';

/**
 * Links per request (at most about 600 KB of JSON). It bounds one request, not an import: the import
 * form sends a longer paste as several imports, which wait in the queue.
 */
export const MAX_REPLAY_LINKS_PER_REQUEST = 5_000;

export const ImportShowdownReplaysSchema = z.object({
	/** Team the games are filed under. */
	teamId: z.uuid(),
	/** replay.pokemonshowdown.com links (private ones with their password) or bare replay ids. */
	urls: z.array(z.string().trim().min(1).max(300)).min(1).max(MAX_REPLAY_LINKS_PER_REQUEST),
});

export type ImportShowdownReplays = z.infer<typeof ImportShowdownReplaysSchema>;
