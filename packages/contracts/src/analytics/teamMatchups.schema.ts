import { z } from 'zod';
import { StatsMonSchema } from './statsMon.schema';
import { WinRecordSchema } from './winRecord.schema';

export const MatchupSchema = z.object({
	mon: StatsMonSchema,
	/**
	 * The games it was in the opponent's six (or brought, where the six is not known) and how they
	 * went: the record against teams with it.
	 */
	vs: WinRecordSchema,
	/** The same by match: Bo3 sets and Bo1 games it was in, by the match result. */
	matches: WinRecordSchema,
	/** The games the opponent brought it and how they went. */
	brought: WinRecordSchema,
	/** How often it was brought when it was in the six, 0–100. */
	attendancePct: z.number().nullable(),
});

/** How the team does against every Pokémon its opponents had. */
export const TeamMatchupsSchema = z.object({
	games: z.number().int(),
	/** Games a Pokémon needs to be seen in before it is ranked below. */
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
