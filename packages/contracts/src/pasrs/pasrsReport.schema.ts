import { z } from 'zod';

/** A percentage (0–100); null when there is nothing to divide by. */
const PercentSchema = z.number().nullable();

/** A Pokémon as the report names it, with its sprite when the name is a known species. */
export const PasrsMonSchema = z.object({
	name: z.string(),
	spriteId: z.string().nullable(),
});

export const PasrsRecordSchema = z.object({
	games: z.number().int(),
	wins: z.number().int(),
	winPct: PercentSchema,
});

export const PasrsUsageSchema = PasrsRecordSchema.extend({
	/** Share of all played games. */
	usagePct: PercentSchema,
});

export const PasrsMatchupSchema = z.object({
	mon: PasrsMonSchema,
	/** Games it was in the opponent's six. */
	present: z.number().int(),
	/** Games the opponent brought it. */
	faced: z.number().int(),
	/** Of those, games the user won. */
	beaten: z.number().int(),
	winPct: PercentSchema,
	/** How often it was brought when it was in the six. */
	attendancePct: PercentSchema,
});

const PasrsResultSchema = z.enum(['WIN', 'LOSS']).nullable();

/**
 * The PASRS spreadsheet report over a team's imported Showdown games, computed by the verbatim port
 * of the sheet (its quirks included; only mega evolutions use the port's corrected comparison).
 */
export const PasrsReportSchema = z.object({
	teamId: z.uuid(),
	/** Imported Showdown games the report is built from, oldest first. */
	replayCount: z.number().int(),
	overall: z.object({
		played: z.number().int(),
		wins: z.number().int(),
		losses: z.number().int(),
		winPct: PercentSchema,
		openTeamSheets: PasrsRecordSchema,
		closedTeamSheets: PasrsRecordSchema,
	}),
	/** The team's six in paste order: brought, led and mega evolved. */
	usage: z.array(
		z.object({
			mon: PasrsMonSchema,
			brought: PasrsUsageSchema,
			led: PasrsUsageSchema,
			mega: PasrsRecordSchema,
		})
	),
	/** Every pair of the six as a lead, most-led first. */
	leadCombos: z.array(
		z.object({
			mons: z.tuple([PasrsMonSchema, PasrsMonSchema]),
			led: z.number().int(),
			wins: z.number().int(),
			winPct: PercentSchema,
		})
	),
	matchups: z.object({
		/** Every Pokémon seen in an opponent's six, most often seen first. */
		table: z.array(PasrsMatchupSchema),
		/** Highest and lowest win rate against, among those faced more than 3 times. */
		best: z.array(PasrsMatchupSchema),
		worst: z.array(PasrsMatchupSchema),
		/** Most and least often brought when in the six, among those seen more than 3 times. */
		highestAttendance: z.array(PasrsMatchupSchema),
		lowestAttendance: z.array(PasrsMatchupSchema),
	}),
	/** Uses of each team member's four paste moves. */
	moves: z.array(
		z.object({
			mon: PasrsMonSchema,
			moves: z.array(z.object({ move: z.string(), count: z.number().int() })),
		})
	),
	/** Bo3 sets in order. */
	matchByMatch: z.array(
		z.object({
			opponent: z.string(),
			result: PasrsResultSchema,
			/** e.g. "W L W". */
			games: z.string(),
			opponentSix: z.array(PasrsMonSchema),
			/** Replay links of games 1–3; null for a game not imported. */
			replays: z.array(z.string().nullable()),
		})
	),
	gameByGame: z.array(
		z.object({
			number: z.number().int(),
			url: z.string(),
			opponent: z.string(),
			result: PasrsResultSchema,
			leads: z.array(PasrsMonSchema),
			back: z.array(PasrsMonSchema),
			opponentLeads: z.array(PasrsMonSchema),
			opponentBack: z.array(PasrsMonSchema),
			mega: PasrsMonSchema.nullable(),
			opponentMega: PasrsMonSchema.nullable(),
			openTeamSheets: z.boolean(),
			/** Game 1–3 of a Bo3 set; null for a Bo1 game. */
			setGame: z.number().int().nullable(),
		})
	),
});

export type PasrsMon = z.infer<typeof PasrsMonSchema>;
export type PasrsRecord = z.infer<typeof PasrsRecordSchema>;
export type PasrsMatchup = z.infer<typeof PasrsMatchupSchema>;
export type PasrsReport = z.infer<typeof PasrsReportSchema>;
