import { z } from 'zod';

/** The ways to sign in that depend on how the API is configured. */
export const AuthProvidersSchema = z.object({
	discord: z.boolean(),
});

export type AuthProviders = z.infer<typeof AuthProvidersSchema>;
