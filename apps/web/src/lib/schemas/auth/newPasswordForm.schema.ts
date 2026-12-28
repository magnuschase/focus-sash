import { z } from 'zod';

export const NewPasswordFormSchema = z.object({
	password: z.string().min(8, 'At least 8 characters').max(128, 'At most 128 characters'),
});

export type NewPasswordFormValues = z.infer<typeof NewPasswordFormSchema>;
