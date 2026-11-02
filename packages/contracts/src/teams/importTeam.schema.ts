import { z } from 'zod';

export const TEAM_NAME_MAX_LENGTH = 60;
export const PASTE_MAX_LENGTH = 10_000;

/** POST /teams: import from a pokepast.es link or from pasted Showdown export text (exactly one). */
export const ImportTeamSchema = z
	.strictObject({
		name: z.string().trim().min(1).max(TEAM_NAME_MAX_LENGTH).optional(),
		formatId: z.string().min(1),
		pasteUrl: z.url().optional(),
		pasteText: z.string().trim().min(1).max(PASTE_MAX_LENGTH).optional(),
	})
	.refine((input) => Boolean(input.pasteUrl) !== Boolean(input.pasteText), {
		message: 'Provide either pasteUrl or pasteText',
		path: ['pasteText'],
	});

export type ImportTeam = z.infer<typeof ImportTeamSchema>;
