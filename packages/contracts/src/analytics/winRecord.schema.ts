import { z } from 'zod';

/** Games (or matches) with a result, and how they went. */
export const WinRecordSchema = z.object({
	games: z.number().int(),
	wins: z.number().int(),
	losses: z.number().int(),
	/** 0–100; null without games. */
	winPct: z.number().nullable(),
});

export type WinRecord = z.infer<typeof WinRecordSchema>;
