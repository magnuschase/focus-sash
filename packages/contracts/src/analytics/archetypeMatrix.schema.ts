import { z } from 'zod';
import { StatsMonSchema } from './statsMon.schema';
import { WinRecordSchema } from './winRecord.schema';
import { PALETTE_COLOR } from '../common/PaletteColor.enum';

/** Every team of the user's in a format against every archetype it met: the game records. */
export const ArchetypeMatrixSchema = z.object({
	/** Teams with a tagged game, active first. */
	teams: z.array(
		z.object({
			id: z.uuid(),
			name: z.string(),
			archived: z.boolean(),
			six: z.array(StatsMonSchema),
		})
	),
	/** Archetypes met, most played first. */
	archetypes: z.array(
		z.object({ id: z.uuid(), name: z.string(), color: z.enum(PALETTE_COLOR).nullable() })
	),
	cells: z.array(WinRecordSchema.extend({ teamId: z.uuid(), archetypeId: z.uuid() })),
});

export const ArchetypeMatrixQuerySchema = z.object({
	formatId: z.string().min(1),
});

export type ArchetypeMatrix = z.infer<typeof ArchetypeMatrixSchema>;
export type ArchetypeMatrixQuery = z.infer<typeof ArchetypeMatrixQuerySchema>;
