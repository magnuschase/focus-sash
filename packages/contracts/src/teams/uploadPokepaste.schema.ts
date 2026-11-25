import { z } from 'zod';
import { TEAM_SHEET } from './TeamSheet.enum';

/** pokepast.es sets no limit of its own; this keeps its page readable. */
export const POKEPASTE_FIELD_MAX_LENGTH = 100;

/** A team uploaded to pokepast.es. */
export const UploadPokepasteSchema = z.strictObject({
	sheet: z.enum(TEAM_SHEET),
	/** The paste's title; the team's name when left out ("(OTS)" added for an open sheet). */
	title: z.string().trim().max(POKEPASTE_FIELD_MAX_LENGTH).optional(),
	/** Shown as "by …" on the paste; none when left out. */
	author: z.string().trim().max(POKEPASTE_FIELD_MAX_LENGTH).optional(),
});

export type UploadPokepaste = z.infer<typeof UploadPokepasteSchema>;
