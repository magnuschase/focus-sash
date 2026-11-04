import { z } from 'zod';
import { StatsMonSchema } from '../analytics/statsMon.schema';

/** A player of a Limitless tournament with the team sheet they played. */
export const LimitlessStandingResultSchema = z.object({
	/** Their username. */
	player: z.string(),
	name: z.string(),
	placing: z.number().int().nullable(),
	record: z.object({ wins: z.number().int(), losses: z.number().int(), ties: z.number().int() }),
	/** In team sheet order, the Pokémon the dex knows; empty without a sheet. */
	team: z.array(
		z.object({
			mon: StatsMonSchema,
			item: z.string().nullable(),
			ability: z.string().nullable(),
			nature: z.string().nullable(),
			moves: z.array(z.string()),
		})
	),
});

/** A page of a Limitless tournament's standings, with the tournament. */
export const LimitlessStandingPageSchema = z.object({
	tournament: z.object({
		externalId: z.string(),
		name: z.string(),
		url: z.string(),
		startsAt: z.iso.datetime(),
		players: z.number().int(),
	}),
	items: z.array(LimitlessStandingResultSchema),
	page: z.number().int(),
	pageSize: z.number().int(),
	total: z.number().int(),
});

export type LimitlessStandingResult = z.infer<typeof LimitlessStandingResultSchema>;
export type LimitlessStandingPage = z.infer<typeof LimitlessStandingPageSchema>;
