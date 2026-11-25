import { z } from 'zod';
import { PASTE_MAX_LENGTH } from './importTeam.schema';

/**
 * A team's six read again: from a pokepast.es link, which becomes the team's link, or from pasted
 * Showdown export text (exactly one).
 */
export const ReplaceTeamPasteSchema = z
	.strictObject({
		pasteUrl: z.url().optional(),
		pasteText: z.string().trim().min(1).max(PASTE_MAX_LENGTH).optional(),
	})
	.refine((input) => Boolean(input.pasteUrl) !== Boolean(input.pasteText), {
		message: 'Provide either pasteUrl or pasteText',
		path: ['pasteText'],
	});

export type ReplaceTeamPaste = z.infer<typeof ReplaceTeamPasteSchema>;
