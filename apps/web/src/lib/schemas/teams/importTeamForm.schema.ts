import { z } from 'zod';

export const IMPORT_SOURCE = {
	Link: 'link',
	Text: 'text',
} as const;

export type ImportSource = (typeof IMPORT_SOURCE)[keyof typeof IMPORT_SOURCE];

const POKEPASTE_LINK = /pokepast\.es\/[0-9a-f]{8,32}/i;

/** Only the field of the selected source is required; the API re-validates everything. */
export const createImportTeamFormSchema = (source: ImportSource) =>
	z.object({
		name: z.string().trim().max(60, 'At most 60 characters'),
		formatId: z.string().min(1, 'Pick a format'),
		pasteUrl:
			source === IMPORT_SOURCE.Link
				? z.string().trim().regex(POKEPASTE_LINK, 'Paste a pokepast.es link')
				: z.string(),
		pasteText:
			source === IMPORT_SOURCE.Text
				? z.string().trim().min(1, 'Paste your team').max(10_000, 'The paste is too long')
				: z.string(),
	});

export type ImportTeamFormValues = z.infer<ReturnType<typeof createImportTeamFormSchema>>;
