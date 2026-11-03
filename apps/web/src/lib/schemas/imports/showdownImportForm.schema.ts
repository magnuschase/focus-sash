import { MAX_REPLAYS_PER_IMPORT } from '@focus-sash/contracts';
import { z } from 'zod';
import { splitReplayLinks } from '@/lib/splitReplayLinks';

export const SHOWDOWN_IMPORT_MODE = {
	Links: 'links',
	User: 'user',
} as const;

export type ShowdownImportMode = (typeof SHOWDOWN_IMPORT_MODE)[keyof typeof SHOWDOWN_IMPORT_MODE];

/** Only the fields of the selected mode are required; the API re-validates every link. */
export const createShowdownImportFormSchema = (mode: ShowdownImportMode) =>
	z.object({
		teamId: z.string().min(1, 'Pick the team you played'),
		links:
			mode === SHOWDOWN_IMPORT_MODE.Links
				? z
						.string()
						.refine((text) => splitReplayLinks(text).length > 0, 'Paste at least one replay link')
						.refine(
							(text) => splitReplayLinks(text).length <= MAX_REPLAYS_PER_IMPORT,
							`At most ${MAX_REPLAYS_PER_IMPORT} replays per import`
						)
				: z.string(),
		username:
			mode === SHOWDOWN_IMPORT_MODE.User
				? z.string().trim().min(1, 'Enter a Showdown name').max(18, 'At most 18 characters')
				: z.string(),
		formatId: mode === SHOWDOWN_IMPORT_MODE.User ? z.string().min(1, 'Pick a format') : z.string(),
	});

export type ShowdownImportFormValues = z.infer<ReturnType<typeof createShowdownImportFormSchema>>;
