import { POKEPASTE_FIELD_MAX_LENGTH, TEAM_SHEET } from '@focus-sash/contracts';
import { z } from 'zod';

export const PokepasteUploadFormSchema = z.object({
	sheet: z.enum(TEAM_SHEET),
	author: z
		.string()
		.trim()
		.max(POKEPASTE_FIELD_MAX_LENGTH, `At most ${POKEPASTE_FIELD_MAX_LENGTH} characters`),
});

export type PokepasteUploadFormValues = z.infer<typeof PokepasteUploadFormSchema>;
