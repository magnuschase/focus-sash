import { z } from 'zod';

/** Deleting asks for the password; an account without one (Discord) types its e-mail instead. */
export const createDeleteAccountFormSchema = (emailToType: string | null) =>
	z.object({
		confirmation:
			emailToType === null
				? z.string().min(1, 'Enter your password')
				: z.literal(emailToType, 'Type your e-mail exactly as shown'),
	});

export type DeleteAccountFormValues = z.infer<ReturnType<typeof createDeleteAccountFormSchema>>;
