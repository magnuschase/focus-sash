import { MAX_PASTES_PER_IMPORT, PALETTE_COLOR } from '@focus-sash/contracts';
import { findPokepasteLinks } from '@focus-sash/integrations';
import { z } from 'zod';

/** pokepast.es links anywhere in the text, and the colour of the teams they add. */
export const PasteImportFormSchema = z.object({
	links: z
		.string()
		.refine((text) => findPokepasteLinks(text).length > 0, 'No pokepast.es links found')
		.refine(
			(text) => findPokepasteLinks(text).length <= MAX_PASTES_PER_IMPORT,
			`At most ${MAX_PASTES_PER_IMPORT} links at once`
		),
	color: z.enum(PALETTE_COLOR).nullable(),
});

export type PasteImportFormValues = z.infer<typeof PasteImportFormSchema>;
