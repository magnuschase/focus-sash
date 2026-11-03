import { z } from 'zod';
import { StatsMonSchema } from '../analytics/statsMon.schema';

/** A Pokémon brought to a game, in pick order (1–2 lead, 3–4 back). */
export const PickMonSchema = StatsMonSchema.extend({
	megaEvolved: z.boolean(),
});

export type PickMon = z.infer<typeof PickMonSchema>;
