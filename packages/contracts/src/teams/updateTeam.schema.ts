import { z } from 'zod';
import { TEAM_NAME_MAX_LENGTH } from './importTeam.schema';

export const UpdateTeamSchema = z
	.strictObject({
		name: z.string().trim().min(1).max(TEAM_NAME_MAX_LENGTH).optional(),
		formatId: z.string().min(1).optional(),
	})
	.refine((input) => input.name !== undefined || input.formatId !== undefined, {
		message: 'Nothing to update',
	});

export type UpdateTeam = z.infer<typeof UpdateTeamSchema>;
