import { z } from 'zod';
import { PALETTE_COLOR } from '../common/PaletteColor.enum';

/** The most pokepast.es links one import takes, e.g. a tournament's top 32. */
export const MAX_PASTES_PER_IMPORT = 32;

/**
 * Opposing teams for a team's planner from their pokepast.es links, one entry each, put after the
 * ones already there in the order given.
 */
export const ImportPlannedOpponentsSchema = z.object({
	teamId: z.uuid(),
	pasteUrls: z.array(z.string().trim().min(1).max(200)).min(1).max(MAX_PASTES_PER_IMPORT),
	/** Tints every card it adds; none by default. */
	color: z.enum(PALETTE_COLOR).nullable().default(null),
});

export type ImportPlannedOpponents = z.infer<typeof ImportPlannedOpponentsSchema>;
