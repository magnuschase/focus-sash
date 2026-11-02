import { z } from 'zod';

export const TeamSettingsSchema = z.object({
	name: z.string().trim().min(1, 'Give the team a name').max(60, 'At most 60 characters'),
	formatId: z.string().min(1, 'Pick a format'),
});

export type TeamSettingsValues = z.infer<typeof TeamSettingsSchema>;
