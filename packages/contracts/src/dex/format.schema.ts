import { z } from 'zod';
import { GAME } from './Game.enum';

export const FormatSchema = z.object({
	id: z.string(),
	name: z.string(),
	game: z.enum(Object.values(GAME)),
	regulation: z.string(),
	bestOf: z.union([z.literal(1), z.literal(3)]),
	isActive: z.boolean(),
});

export const FormatListSchema = z.array(FormatSchema);

export type Format = z.infer<typeof FormatSchema>;
