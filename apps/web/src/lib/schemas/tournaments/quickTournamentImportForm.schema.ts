import { z } from 'zod';
import { isTournamentLink } from '@/lib/isTournamentLink';

/** One field: a tournament's link on Limitless or Pokedata; the API reads it again. */
export const QuickTournamentImportFormSchema = z.object({
	link: z.string().refine(isTournamentLink, 'Not a Limitless or Pokedata tournament link'),
});

export type QuickTournamentImportFormValues = z.infer<typeof QuickTournamentImportFormSchema>;
