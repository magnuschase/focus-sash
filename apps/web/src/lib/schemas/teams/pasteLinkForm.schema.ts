import { z } from 'zod';
import { POKEPASTE_LINK } from '@/lib/pokepasteLink';

export const PasteLinkFormSchema = z.object({
	pasteUrl: z.string().trim().regex(POKEPASTE_LINK, 'Paste a pokepast.es link'),
});

export type PasteLinkFormValues = z.infer<typeof PasteLinkFormSchema>;
