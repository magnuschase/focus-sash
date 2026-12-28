import { z } from 'zod';

export const EmailFormSchema = z.object({
	email: z.email('Enter a valid e-mail'),
});

export type EmailFormValues = z.infer<typeof EmailFormSchema>;
