import { z } from 'zod';
import { LeadPairSchema, UsageRecordSchema } from './teamUsage.schema';
import { StatsMonSchema } from './statsMon.schema';
import { WinRecordSchema } from './winRecord.schema';
import { PALETTE_COLOR } from '../common/PaletteColor.enum';

/** How the team does against each archetype its opponents were tagged with. */
export const TeamArchetypesSchema = z.object({
	/** Games with a result. */
	games: z.number().int(),
	/** Matches whose opponent team has no tag. */
	untaggedMatches: z.number().int(),
	/** Most played first. */
	archetypes: z.array(
		z.object({
			archetype: z.object({
				id: z.uuid(),
				name: z.string(),
				color: z.enum(PALETTE_COLOR).nullable(),
				preset: z.boolean(),
				/** A tag given by hand only, without Pokémon. */
				byHand: z.boolean(),
			}),
			/** The games against teams tagged with it. */
			games: WinRecordSchema,
			matches: WinRecordSchema,
			mostCommonLeadPair: LeadPairSchema.nullable(),
			/** By win rate adjusted for how few games back it (Wilson lower bound). */
			bestLeadPair: LeadPairSchema.nullable(),
			/** The team's Pokémon brought most against it, with the record when they were. */
			mostBrought: z.array(UsageRecordSchema.extend({ mon: StatsMonSchema })),
		})
	),
});

export type TeamArchetypes = z.infer<typeof TeamArchetypesSchema>;
