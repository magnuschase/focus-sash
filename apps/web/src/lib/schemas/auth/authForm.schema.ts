import { z } from 'zod';

/** Sign-in and sign-up share one form; only sign-up requires a name. */
export const createAuthFormSchema = (requireName: boolean) =>
	z.object({
		email: z.email('Enter a valid e-mail'),
		password: z.string().min(8, 'At least 8 characters'),
		name: requireName
			? z.string().trim().min(2, 'At least 2 characters').max(50)
			: z.string().optional(),
	});

export type AuthFormValues = z.infer<ReturnType<typeof createAuthFormSchema>>;
