import { Module } from '@nestjs/common';
import {
	fetchChampionsItemIds,
	fetchShowdownItems,
	fetchShowdownMoves,
	fetchShowdownPokedex,
	toItemRecords,
	toMoveRecords,
	toSpeciesRecords,
} from '@focus-sash/integrations';
import { DexSyncJob } from './dex-sync.job';
import { DexRepository } from './dex.repository';
import { DEX_SOURCE } from './dex.tokens';
import type { IDexSource } from './DexSource.interface';

const showdown: IDexSource = {
	species: async () => toSpeciesRecords(await fetchShowdownPokedex()),
	items: async () => {
		const [items, championsIds] = await Promise.all([
			fetchShowdownItems(),
			fetchChampionsItemIds(),
		]);
		return toItemRecords(items, new Set(championsIds));
	},
	moves: async () => toMoveRecords(await fetchShowdownMoves()),
};

@Module({
	providers: [DexSyncJob, DexRepository, { provide: DEX_SOURCE, useValue: showdown }],
})
export class DexModule {}
