import { Inject, Injectable } from '@nestjs/common';
import type { DexSyncResult, Format, SpeciesPage, SpeciesQuery } from '@focus-sash/contracts';
import type { IClock } from '../../common/clock/Clock.interface';
import { CLOCK } from '../../common/clock/clock.provider';
import { toFormatResponse, toSpeciesResponse } from './dex.mapper';
import { DEX_REPOSITORY, SPECIES_SOURCE } from './dex.tokens';
import type { IDexRepository } from './DexRepository.interface';
import type { SpeciesSource } from './SpeciesSource.type';

@Injectable()
export class DexService {
	constructor(
		@Inject(DEX_REPOSITORY) private readonly dexRepository: IDexRepository,
		@Inject(SPECIES_SOURCE) private readonly speciesSource: SpeciesSource,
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

	async hasSpecies() {
		return (await this.dexRepository.countSpecies()) > 0;
	}

	/** Re-imports every species and form from the source (idempotent upsert). */
	async syncSpecies(): Promise<DexSyncResult> {
		const records = await this.speciesSource();
		const count = await this.dexRepository.upsertSpecies(records);
		return { species: count, syncedAt: this.clock.now().toISOString() };
	}
}
