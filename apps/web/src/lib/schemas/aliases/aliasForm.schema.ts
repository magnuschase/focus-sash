import { PLAYER_PLATFORM } from '@focus-sash/contracts';
import { z } from 'zod';

export const AliasFormSchema = z.object({
	platform: z.enum(Object.values(PLAYER_PLATFORM)),
	handle: z.string().trim().min(1, 'Enter a name').max(50, 'At most 50 characters'),
});

export type AliasFormValues = z.infer<typeof AliasFormSchema>;
