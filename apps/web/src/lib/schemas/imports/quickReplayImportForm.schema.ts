import { z } from 'zod';
import { findReplayLinks } from '@/lib/findReplayLinks';

/** One field: a replay link, or anything with links in it; the API re-validates every link. */
export const QuickReplayImportFormSchema = z.object({
	link: z
		.string()
		.refine((text) => findReplayLinks(text).length > 0, 'Not a Pokémon Showdown replay link'),
});

export type QuickReplayImportFormValues = z.infer<typeof QuickReplayImportFormSchema>;
