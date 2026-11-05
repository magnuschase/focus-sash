import { z } from 'zod';

export const TEAM_IMPORT_SOURCE = { File: 'file', Code: 'code' } as const;
export type TeamImportSource = (typeof TEAM_IMPORT_SOURCE)[keyof typeof TEAM_IMPORT_SOURCE];

/** "Into" for a new team made from the file's paste. */
export const NEW_TEAM = 'new';
/** "Format" of a new VS Recorder team: the one of its regulation. */
export const FROM_REGULATION = 'regulation';

/**
 * A team to import: a file (Focus Sash's or VS Recorder's, chosen or pasted) or a VS Recorder share
 * code, the team it goes into, and a new VS Recorder team's format (or its regulation's).
 */
export const TeamImportFormSchema = z
	.object({
		source: z.enum(TEAM_IMPORT_SOURCE),
		/** Pasted JSON; a chosen file is read apart from the form. */
		text: z.string(),
		code: z.string().trim(),
		into: z.string().min(1),
		formatId: z.string(),
	})
	.superRefine((values, context) => {
		if (values.source === TEAM_IMPORT_SOURCE.Code && !/^[A-HJ-NP-Z2-9]{6}$/i.test(values.code)) {
			context.addIssue({
				code: 'custom',
				path: ['code'],
				message: 'A share code has 6 letters and digits',
			});
		}
	});

export type TeamImportFormValues = z.infer<typeof TeamImportFormSchema>;
