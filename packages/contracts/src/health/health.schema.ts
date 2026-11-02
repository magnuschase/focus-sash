import { z } from 'zod';

export const HealthSchema = z.object({
	status: z.enum(['ok', 'degraded']),
	database: z.enum(['up', 'down']),
	time: z.iso.datetime(),
});

export type Health = z.infer<typeof HealthSchema>;
