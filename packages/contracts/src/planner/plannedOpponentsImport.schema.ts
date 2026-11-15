import { z } from 'zod';

/** What an import of pokepast.es links added to the planner, and which links it left out. */
export const PlannedOpponentsImportSchema = z.object({
	/** The opposing teams added, in the planner's order. */
	added: z.array(z.object({ id: z.uuid(), name: z.string(), pasteUrl: z.string() })),
	/** The links left out, with why: not a paste, already in the planner, not readable… */
	skipped: z.array(z.object({ pasteUrl: z.string(), reason: z.string() })),
});

export type PlannedOpponentsImport = z.infer<typeof PlannedOpponentsImportSchema>;
