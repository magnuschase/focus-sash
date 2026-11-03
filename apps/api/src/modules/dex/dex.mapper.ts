import type { Format, Item, Move, Species } from '@focus-sash/contracts';
import type {
	FormatRecord,
	ItemRecord,
	MoveRecord,
	SpeciesRecord,
} from './DexRepository.interface';

export const toSpeciesResponse = (record: SpeciesRecord): Species => ({
	id: record.id,
	num: record.num,
	name: record.name,
	baseSpecies: record.baseSpecies,
	forme: record.forme,
	types: record.types,
	spriteId: record.spriteId,
	isMega: record.isMega,
	abilities: record.abilities,
});

export const toFormatResponse = (record: FormatRecord): Format => ({
	id: record.id,
	name: record.name,
	game: record.game,
	regulation: record.regulation,
	showdownIds: record.showdownIds,
	isActive: record.isActive,
});

export const toItemResponse = (record: ItemRecord): Item => ({
	id: record.id,
	name: record.name,
	spriteNum: record.spriteNum,
	megaEvolvesTo: record.megaEvolvesTo,
});

export const toMoveResponse = (record: MoveRecord): Move => ({
	id: record.id,
	name: record.name,
	type: record.type,
	category: record.category,
});
