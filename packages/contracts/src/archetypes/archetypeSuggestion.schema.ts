import { z } from 'zod';
import { StatsMonSchema } from '../analytics/statsMon.schema';
import { createPageSchema } from '../common/pagination.schema';

/**
 * An archetype worth adding: a pair of Pokémon the user's opponents often brought together (two
 * rows weighing 2, the tag needing both) and the partners that usually came with it (rows of 1).
 */
export const ArchetypeSuggestionSchema = z.object({
	name: z.string(),
	tagThreshold: z.number().int(),
	groups: z.array(
		z.object({ pokemon: z.array(StatsMonSchema), weight: z.number().int(), required: z.boolean() })
	),
	/** The user's matches whose opponent had the pair. */
	matches: z.number().int(),
});

export const ArchetypeSuggestionPageSchema = createPageSchema(ArchetypeSuggestionSchema);

export type ArchetypeSuggestion = z.infer<typeof ArchetypeSuggestionSchema>;
export type ArchetypeSuggestionPage = z.infer<typeof ArchetypeSuggestionPageSchema>;
