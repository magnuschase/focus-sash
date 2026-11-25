import { PASTE_MAX_LENGTH } from '@focus-sash/contracts';
import { z } from 'zod';

export const PasteTextFormSchema = z.object({
	pasteText: z
		.string()
		.trim()
		.min(1, 'Paste your team')
		.max(PASTE_MAX_LENGTH, 'The paste is too long'),
});

export type PasteTextFormValues = z.infer<typeof PasteTextFormSchema>;
