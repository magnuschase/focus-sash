import { inArray } from 'drizzle-orm';
import { items, moves, species } from '../schema';
import type { DatabaseExecutor } from '../matches/DatabaseExecutor.type';

/**
 * The dex's names of the items and moves of an open team sheet (by id), the abilities of the
 * species and their base species, to store a sheet's sets the way the notes write them.
 */
export const findSheetNames = async (
	db: DatabaseExecutor,
	{ itemIds, moveIds, speciesIds }: { itemIds: string[]; moveIds: string[]; speciesIds: string[] }
) => {
	const itemRows = itemIds.length
		? await db
				.select({ id: items.id, name: items.name })
				.from(items)
				.where(inArray(items.id, [...new Set(itemIds)]))
		: [];
	const moveRows = moveIds.length
		? await db
				.select({ id: moves.id, name: moves.name })
				.from(moves)
				.where(inArray(moves.id, [...new Set(moveIds)]))
		: [];
	const speciesRows = speciesIds.length
		? await db
				.select({ id: species.id, abilities: species.abilities, baseSpecies: species.baseSpecies })
				.from(species)
				.where(inArray(species.id, [...new Set(speciesIds)]))
		: [];
	const bases = new Map(speciesRows.map((row) => [row.id, row.baseSpecies]));
	return {
		items: new Map(itemRows.map((row) => [row.id, row.name])),
		moves: new Map(moveRows.map((row) => [row.id, row.name])),
		abilities: new Map(speciesRows.map((row) => [row.id, row.abilities])),
		baseOf: (speciesId: string) => bases.get(speciesId) ?? speciesId,
	};
};
