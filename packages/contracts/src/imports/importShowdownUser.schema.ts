import { z } from 'zod';

export const ImportShowdownUserSchema = z.object({
	/** Team the games are filed under. */
	teamId: z.uuid(),
	/** Showdown name whose public replays are imported (Showdown allows up to 18 characters). */
	username: z.string().trim().min(1).max(18),
	/** Focus Sash format; both its Bo1 and Bo3 ladders are searched. */
	formatId: z.string().min(1),
});

export type ImportShowdownUser = z.infer<typeof ImportShowdownUserSchema>;
