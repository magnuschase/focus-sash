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
import { DexAdminController } from './dex-admin.controller';
import { DexBootstrapService } from './dex-bootstrap.service';
import { DexController } from './dex.controller';
import { DexRepository } from './dex.repository';
import { DexService } from './dex.service';
import { DEX_REPOSITORY, ITEMS_SOURCE, MOVES_SOURCE, SPECIES_SOURCE } from './dex.tokens';
import type { ItemsSource } from './ItemsSource.type';
import type { MovesSource } from './MovesSource.type';
import type { SpeciesSource } from './SpeciesSource.type';

const showdownSpeciesSource: SpeciesSource = async () =>
	toSpeciesRecords(await fetchShowdownPokedex());

const showdownItemsSource: ItemsSource = async () => {
	const [items, championsIds] = await Promise.all([fetchShowdownItems(), fetchChampionsItemIds()]);
	return toItemRecords(items, new Set(championsIds));
};

const showdownMovesSource: MovesSource = async () => toMoveRecords(await fetchShowdownMoves());

@Module({
	controllers: [DexController, DexAdminController],
	providers: [
		DexService,
		DexBootstrapService,
		{ provide: DEX_REPOSITORY, useClass: DexRepository },
		{ provide: SPECIES_SOURCE, useValue: showdownSpeciesSource },
		{ provide: ITEMS_SOURCE, useValue: showdownItemsSource },
		{ provide: MOVES_SOURCE, useValue: showdownMovesSource },
	],
	exports: [DexService],
})
export class DexModule {}
