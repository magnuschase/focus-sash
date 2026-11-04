import { z } from 'zod';
import { isLimitlessTournamentLink } from '@/lib/isLimitlessTournamentLink';

/** One field: a Limitless tournament's link or id; the API reads it again. */
export const QuickTournamentImportFormSchema = z.object({
	link: z.string().refine(isLimitlessTournamentLink, 'Not a Limitless tournament link'),
});

export type QuickTournamentImportFormValues = z.infer<typeof QuickTournamentImportFormSchema>;
