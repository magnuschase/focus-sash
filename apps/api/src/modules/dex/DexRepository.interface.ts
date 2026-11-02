import type { SpeciesQuery } from '@focus-sash/contracts';
import type { formats, species } from '@focus-sash/db';
import type { IItemRecord, ISpeciesRecord } from '@focus-sash/integrations';

export type SpeciesRecord = typeof species.$inferSelect;
export type FormatRecord = typeof formats.$inferSelect;

export interface IDexRepository {
	findSpeciesPage(query: SpeciesQuery): Promise<{ items: SpeciesRecord[]; total: number }>;
	findFormats(): Promise<FormatRecord[]>;
	upsertSpecies(records: ISpeciesRecord[]): Promise<number>;
	countSpecies(): Promise<number>;
	upsertItems(records: IItemRecord[]): Promise<number>;
	countItems(): Promise<number>;
}
