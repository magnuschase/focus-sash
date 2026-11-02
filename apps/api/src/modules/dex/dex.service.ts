import { Inject, Injectable } from '@nestjs/common';
import type { DexSyncResult, Format, SpeciesPage, SpeciesQuery } from '@focus-sash/contracts';
import type { IClock } from '../../common/clock/Clock.interface';
import { CLOCK } from '../../common/clock/clock.provider';
import { toFormatResponse, toSpeciesResponse } from './dex.mapper';
import { DEX_REPOSITORY, ITEMS_SOURCE, SPECIES_SOURCE } from './dex.tokens';
import type { IDexRepository } from './DexRepository.interface';
import type { ItemsSource } from './ItemsSource.type';
import type { SpeciesSource } from './SpeciesSource.type';

@Injectable()
export class DexService {
	constructor(
		@Inject(DEX_REPOSITORY) private readonly dexRepository: IDexRepository,
		@Inject(SPECIES_SOURCE) private readonly speciesSource: SpeciesSource,
		@Inject(ITEMS_SOURCE) private readonly itemsSource: ItemsSource,
		@Inject(CLOCK) private readonly clock: IClock
	) {}

	async listSpecies(query: SpeciesQuery): Promise<SpeciesPage> {
		const { items, total } = await this.dexRepository.findSpeciesPage(query);
		return {
			items: items.map(toSpeciesResponse),
			page: query.page,
			pageSize: query.pageSize,
			total,
		};
	}

	async listFormats(): Promise<Format[]> {
		return (await this.dexRepository.findFormats()).map(toFormatResponse);
	}

	/** True while species or items have never been synced. */
	async needsSync() {
		const [species, items] = await Promise.all([
			this.dexRepository.countSpecies(),
			this.dexRepository.countItems(),
		]);
		return species === 0 || items === 0;
	}

	/** Re-imports every species, form and held item from the sources (idempotent upserts). */
	async syncDex(): Promise<DexSyncResult> {
		const [speciesRecords, itemRecords] = await Promise.all([
			this.speciesSource(),
			this.itemsSource(),
		]);
		const species = await this.dexRepository.upsertSpecies(speciesRecords);
		const items = await this.dexRepository.upsertItems(itemRecords);
		return { species, items, syncedAt: this.clock.now().toISOString() };
	}
}
