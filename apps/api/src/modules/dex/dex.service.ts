import { Inject, Injectable } from '@nestjs/common';
import type {
	DexSyncResult,
	Format,
	ItemPage,
	ItemsQuery,
	MovePage,
	MovesQuery,
	Species,
	SpeciesPage,
	SpeciesQuery,
} from '@focus-sash/contracts';
import { NotFoundError } from '../../common/errors/NotFoundError';
import type { IClock } from '../../common/clock/Clock.interface';
import { CLOCK } from '../../common/clock/clock.provider';
import { toFormatResponse, toItemResponse, toMoveResponse, toSpeciesResponse } from './dex.mapper';
import { DEX_REPOSITORY, ITEMS_SOURCE, MOVES_SOURCE, SPECIES_SOURCE } from './dex.tokens';
import type { IDexRepository } from './DexRepository.interface';
import type { ItemsSource } from './ItemsSource.type';
import type { MovesSource } from './MovesSource.type';
import type { SpeciesSource } from './SpeciesSource.type';

@Injectable()
export class DexService {
	constructor(
		@Inject(DEX_REPOSITORY) private readonly dexRepository: IDexRepository,
		@Inject(SPECIES_SOURCE) private readonly speciesSource: SpeciesSource,
		@Inject(ITEMS_SOURCE) private readonly itemsSource: ItemsSource,
		@Inject(MOVES_SOURCE) private readonly movesSource: MovesSource,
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

	/** One species with its abilities, e.g. to offer them for a Pokémon in match notes. */
	async getSpecies(speciesId: string): Promise<Species> {
		const record = await this.dexRepository.findSpecies(speciesId);
		if (!record) {
			throw new NotFoundError('Species not found', 'SPECIES_NOT_FOUND');
		}
		return toSpeciesResponse(record);
	}

	async listItems(query: ItemsQuery): Promise<ItemPage> {
		const { items, total } = await this.dexRepository.findItemsPage(query);
		return { items: items.map(toItemResponse), page: query.page, pageSize: query.pageSize, total };
	}

	async listMoves(query: MovesQuery): Promise<MovePage> {
		const { items, total } = await this.dexRepository.findMovesPage(query);
		return { items: items.map(toMoveResponse), page: query.page, pageSize: query.pageSize, total };
	}

	async listFormats(): Promise<Format[]> {
		return (await this.dexRepository.findFormats()).map(toFormatResponse);
	}

	/**
	 * True while species, items (or which of them Champions has) or moves have never been synced, or
	 * species were stored before the dex said what each one counts as.
	 */
	async needsSync() {
		const [toResync, ...counts] = await Promise.all([
			this.dexRepository.countSpeciesToResync(),
			this.dexRepository.countSpecies(),
			this.dexRepository.countItems(),
			this.dexRepository.countChampionsItems(),
			this.dexRepository.countMoves(),
		]);
		return toResync > 0 || counts.some((total) => total === 0);
	}

	/**
	 * Re-imports every species, form, held item and move from the sources (idempotent upserts), then
	 * tags every match again, as a species may count as another one now.
	 */
	async syncDex(): Promise<DexSyncResult> {
		const [speciesRecords, itemRecords, moveRecords] = await Promise.all([
			this.speciesSource(),
			this.itemsSource(),
			this.movesSource(),
		]);
		const species = await this.dexRepository.upsertSpecies(speciesRecords);
		const items = await this.dexRepository.upsertItems(itemRecords);
		const moves = await this.dexRepository.upsertMoves(moveRecords);
		await this.dexRepository.retagAllMatches();
		return { species, items, moves, syncedAt: this.clock.now().toISOString() };
	}
}
