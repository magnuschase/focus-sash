import { z } from 'zod';

/** replay.pokemonshowdown.com/<id>.json (the fields Focus Sash uses). */
export const ShowdownReplaySchema = z.object({
	/** Without the private-replay password. */
	id: z.string(),
	formatid: z.string(),
	/** Display name, e.g. "[Gen 9 Champions] VGC 2026 Reg M-C (Bo3)". */
	format: z.string(),
	players: z.array(z.string()),
	log: z.string(),
	/** Unix seconds. */
	uploadtime: z.number().int(),
	rating: z.number().int().nullish(),
	password: z.string().nullish(),
});

export type ShowdownReplay = z.infer<typeof ShowdownReplaySchema>;
