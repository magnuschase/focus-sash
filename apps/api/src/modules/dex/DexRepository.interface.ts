import type { ItemsQuery, MovesQuery, SpeciesQuery } from '@focus-sash/contracts';
import type { formats, items, moves, species } from '@focus-sash/db';
import type { IItemRecord, IMoveRecord, ISpeciesRecord } from '@focus-sash/integrations';

export type SpeciesRecord = typeof species.$inferSelect;
export type FormatRecord = typeof formats.$inferSelect;
export type ItemRecord = typeof items.$inferSelect;
export type MoveRecord = typeof moves.$inferSelect;

export interface IDexRepository {
	findSpeciesPage(query: SpeciesQuery): Promise<{ items: SpeciesRecord[]; total: number }>;
	findSpecies(speciesId: string): Promise<SpeciesRecord | null>;
	findItemsPage(query: ItemsQuery): Promise<{ items: ItemRecord[]; total: number }>;
	findMovesPage(query: MovesQuery): Promise<{ items: MoveRecord[]; total: number }>;
	findFormats(): Promise<FormatRecord[]>;
	upsertSpecies(records: ISpeciesRecord[]): Promise<number>;
	countSpecies(): Promise<number>;
	/** Species stored before the dex said what each one counts as. */
	countSpeciesToResync(): Promise<number>;
	/** Tags every match again, as what a species counts as may have changed. */
	retagAllMatches(): Promise<number>;
	upsertItems(records: IItemRecord[]): Promise<number>;
	countItems(): Promise<number>;
	/** Items marked as available in Pokémon Champions. */
	countChampionsItems(): Promise<number>;
	upsertMoves(records: IMoveRecord[]): Promise<number>;
	countMoves(): Promise<number>;
}
