import type { CreatePlayerAlias, PlayerPlatform } from '@focus-sash/contracts';
import type { playerAliases } from '@focus-sash/db';

export type PlayerAliasRecord = typeof playerAliases.$inferSelect;

export interface IAliasesRepository {
	findAll(userId: string): Promise<PlayerAliasRecord[]>;
	countByPlatform(userId: string, platform: PlayerPlatform): Promise<number>;
	create(userId: string, alias: CreatePlayerAlias): Promise<PlayerAliasRecord>;
	delete(userId: string, aliasId: string): Promise<boolean>;
}
