import { z } from 'zod';
import { StatsMonSchema } from './statsMon.schema';
import { WinRecordSchema } from './winRecord.schema';

export const UsageRecordSchema = WinRecordSchema.extend({
	/** Share of the team's games, 0–100; null without games. */
	usagePct: z.number().nullable(),
});

export const LeadPairSchema = UsageRecordSchema.extend({
	mons: z.tuple([StatsMonSchema, StatsMonSchema]),
});

/** How the team's six were brought, led and mega evolved, and how those games went. */
export const TeamUsageSchema = z.object({
	/** Games with a result and the team's picks. */
	games: z.number().int(),
	/** The six in slot order. */
	members: z.array(
		z.object({
			mon: StatsMonSchema,
			brought: UsageRecordSchema,
			led: UsageRecordSchema,
			mega: UsageRecordSchema,
		})
	),
	leadPairs: z.object({
		/** Most played first. */
		mostCommon: z.array(LeadPairSchema),
		/** By win rate adjusted for how few games back it (Wilson lower bound), best first. */
		best: z.array(LeadPairSchema),
	}),
});

export type UsageRecord = z.infer<typeof UsageRecordSchema>;
export type LeadPair = z.infer<typeof LeadPairSchema>;
export type TeamUsage = z.infer<typeof TeamUsageSchema>;
