import { z } from 'zod';
import { GAME } from './Game.enum';

export const FormatSchema = z.object({
	id: z.string(),
	name: z.string(),
	game: z.enum(Object.values(GAME)),
	regulation: z.string(),
	/** Showdown format ids played under this regulation (its Bo1 and Bo3 ladders). */
	showdownIds: z.array(z.string()),
	isActive: z.boolean(),
});

export const FormatListSchema = z.array(FormatSchema);

export type Format = z.infer<typeof FormatSchema>;
