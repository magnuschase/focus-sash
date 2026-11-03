import { z } from 'zod';

export const DexSyncResultSchema = z.object({
	species: z.number().int(),
	items: z.number().int(),
	moves: z.number().int(),
	syncedAt: z.iso.datetime(),
});

export type DexSyncResult = z.infer<typeof DexSyncResultSchema>;
