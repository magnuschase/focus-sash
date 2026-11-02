import { z } from 'zod';
import { USER_ROLE } from '../auth/UserRole.enum';

export const MeSchema = z.object({
	id: z.string(),
	name: z.string(),
	email: z.email(),
	image: z.string().nullable(),
	role: z.enum(Object.values(USER_ROLE)),
	createdAt: z.iso.datetime(),
});

export type Me = z.infer<typeof MeSchema>;
