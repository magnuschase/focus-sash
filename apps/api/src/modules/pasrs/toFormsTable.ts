import type { FormsTable } from '@focus-sash/pasrs';
import type { IPasrsSpeciesRecord } from './PasrsRepository.interface';

/**
 * Stands in for the sheet's hidden "Forms" tab: a forme without a nickname shows up in battle under
 * its base species (e.g. "Urshifu-Rapid-Strike" as "Urshifu"), which is the name its moves are logged with.
 */
export const toFormsTable = (records: IPasrsSpeciesRecord[]): FormsTable =>
	Object.fromEntries(
		records
			.filter((record) => record.name !== record.baseSpecies)
			.map((record) => [record.name, { simple: record.baseSpecies, moves: record.baseSpecies }])
	);
