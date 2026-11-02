import { z } from 'zod';
import { PLAYER_PLATFORM } from './PlayerPlatform.enum';

export const PlayerAliasSchema = z.object({
	id: z.uuid(),
	platform: z.enum(Object.values(PLAYER_PLATFORM)),
	handle: z.string(),
	createdAt: z.iso.datetime(),
});

export const CreatePlayerAliasSchema = z.strictObject({
	platform: z.enum(Object.values(PLAYER_PLATFORM)),
	handle: z.string().trim().min(1).max(50),
});

export type PlayerAlias = z.infer<typeof PlayerAliasSchema>;
export type CreatePlayerAlias = z.infer<typeof CreatePlayerAliasSchema>;
