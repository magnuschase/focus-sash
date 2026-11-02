import { Module } from '@nestjs/common';
import { fetchShowdownPokedex, toSpeciesRecords } from '@focus-sash/integrations';
import { DexAdminController } from './dex-admin.controller';
import { DexBootstrapService } from './dex-bootstrap.service';
import { DexController } from './dex.controller';
import { DexRepository } from './dex.repository';
import { DexService } from './dex.service';
import { DEX_REPOSITORY, SPECIES_SOURCE } from './dex.tokens';
import type { SpeciesSource } from './SpeciesSource.type';

const showdownSpeciesSource: SpeciesSource = async () =>
	toSpeciesRecords(await fetchShowdownPokedex());

@Module({
	controllers: [DexController, DexAdminController],
	providers: [
		DexService,
		DexBootstrapService,
		{ provide: DEX_REPOSITORY, useClass: DexRepository },
		{ provide: SPECIES_SOURCE, useValue: showdownSpeciesSource },
	],
	exports: [DexService],
})
export class DexModule {}
