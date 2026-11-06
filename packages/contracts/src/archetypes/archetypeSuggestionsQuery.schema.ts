import { z } from 'zod';

/** Archetypes worth adding in a format, from the opponents the user met. */
export const ArchetypeSuggestionsQuerySchema = z.object({ formatId: z.string().min(1) });

export type ArchetypeSuggestionsQuery = z.infer<typeof ArchetypeSuggestionsQuerySchema>;
