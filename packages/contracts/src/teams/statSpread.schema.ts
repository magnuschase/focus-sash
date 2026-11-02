import { z } from 'zod';

const stat = z.number().int().min(0).max(255);

export const StatSpreadSchema = z
	.object({ hp: stat, atk: stat, def: stat, spa: stat, spd: stat, spe: stat })
	.partial();

export type StatSpreadValues = z.infer<typeof StatSpreadSchema>;
