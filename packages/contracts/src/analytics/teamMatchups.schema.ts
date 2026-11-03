import { z } from 'zod';
import { StatsMonSchema } from './statsMon.schema';

export const MatchupSchema = z.object({
	mon: StatsMonSchema,
	/** Games it was in the opponent's six. */
	present: z.number().int(),
	/** Games the opponent brought it. */
	faced: z.number().int(),
	wins: z.number().int(),
	losses: z.number().int(),
	/** Win rate in the games it was brought, 0–100. */
	winPct: z.number().nullable(),
	/** How often it was brought when it was in the six, 0–100. */
	attendancePct: z.number().nullable(),
});

/** How the team does against every Pokémon its opponents had. */
export const TeamMatchupsSchema = z.object({
	games: z.number().int(),
	/** Encounters a Pokémon needs before it is ranked below. */
	minEncounters: z.number().int(),
	/** Most often seen first. */
	table: z.array(MatchupSchema),
	best: z.array(MatchupSchema),
	worst: z.array(MatchupSchema),
	highestAttendance: z.array(MatchupSchema),
	lowestAttendance: z.array(MatchupSchema),
});

export type Matchup = z.infer<typeof MatchupSchema>;
export type TeamMatchups = z.infer<typeof TeamMatchupsSchema>;
