import type { Format, Species } from '@focus-sash/contracts';
import type { FormatRecord, SpeciesRecord } from './DexRepository.interface';

export const toSpeciesResponse = (record: SpeciesRecord): Species => ({
	id: record.id,
	num: record.num,
	name: record.name,
	baseSpecies: record.baseSpecies,
	forme: record.forme,
	types: record.types,
	spriteId: record.spriteId,
	isMega: record.isMega,
});

export const toFormatResponse = (record: FormatRecord): Format => ({
	id: record.id,
	name: record.name,
	game: record.game,
	regulation: record.regulation,
	bestOf: record.bestOf === 3 ? 3 : 1,
	isActive: record.isActive,
});
