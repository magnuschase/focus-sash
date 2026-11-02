import { Module } from '@nestjs/common';
import {
	fetchShowdownItems,
	fetchShowdownPokedex,
	toItemRecords,
	toSpeciesRecords,
} from '@focus-sash/integrations';
import { DexAdminController } from './dex-admin.controller';
import { DexBootstrapService } from './dex-bootstrap.service';
import { DexController } from './dex.controller';
import { DexRepository } from './dex.repository';
import { DexService } from './dex.service';
import { DEX_REPOSITORY, ITEMS_SOURCE, SPECIES_SOURCE } from './dex.tokens';
import type { ItemsSource } from './ItemsSource.type';
import type { SpeciesSource } from './SpeciesSource.type';

const showdownSpeciesSource: SpeciesSource = async () =>
	toSpeciesRecords(await fetchShowdownPokedex());

const showdownItemsSource: ItemsSource = async () => toItemRecords(await fetchShowdownItems());

@Module({
	controllers: [DexController, DexAdminController],
	providers: [
		DexService,
		DexBootstrapService,
		{ provide: DEX_REPOSITORY, useClass: DexRepository },
		{ provide: SPECIES_SOURCE, useValue: showdownSpeciesSource },
		{ provide: ITEMS_SOURCE, useValue: showdownItemsSource },
	],
	exports: [DexService],
})
export class DexModule {}
