import { z } from 'zod';

export const SystemPingSchema = z.object({
	requestedAt: z.iso.datetime(),
	requestedBy: z.string().optional(),
});

export type SystemPing = z.infer<typeof SystemPingSchema>;
