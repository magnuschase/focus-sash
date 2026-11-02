import type { PlayerAlias } from '@focus-sash/contracts';
import type { PlayerAliasRecord } from './AliasesRepository.interface';

export const toPlayerAliasResponse = (record: PlayerAliasRecord): PlayerAlias => ({
	id: record.id,
	platform: record.platform,
	handle: record.handle,
	createdAt: record.createdAt.toISOString(),
});
