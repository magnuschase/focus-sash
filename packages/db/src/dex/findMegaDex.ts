import { eq, isNotNull } from 'drizzle-orm';
import type { IMegaDex } from '@focus-sash/contracts';
import { items, species } from '../schema';
import type { DatabaseExecutor } from '../matches/DatabaseExecutor.type';

/** A name as an id: "Charizardite Y" → "charizarditey". */
const asId = (name: string) => name.toLowerCase().replace(/[^a-z0-9]+/g, '');

/**
 * The dex's Mega forms and Mega Stones, for archetype scoring; `baseOf` and `sameAs` answer for the
 * other species. Base species come back as ids, whether `baseOf` gives names or ids.
 */
export const findMegaDex = async (
	db: DatabaseExecutor,
	{
		baseOf,
		sameAs,
	}: { baseOf: (speciesId: string) => string; sameAs: (speciesId: string) => string }
): Promise<IMegaDex> => {
	const megaRows = await db
		.select({ id: species.id, name: species.name, baseSpecies: species.baseSpecies })
		.from(species)
		.where(eq(species.isMega, true));
	const stoneRows = await db
		.select({ id: items.id, megaEvolvesTo: items.megaEvolvesTo })
		.from(items)
		.where(isNotNull(items.megaEvolvesTo));
	const megaBases = new Map(megaRows.map((row) => [row.id, asId(row.baseSpecies)]));
	const megaIds = new Map(megaRows.map((row) => [row.name, row.id]));
	const stones = new Map(
		stoneRows.flatMap(({ id, megaEvolvesTo }) => {
			const mega = megaEvolvesTo ? megaIds.get(megaEvolvesTo) : undefined;
			return mega ? [[id, mega] as const] : [];
		})
	);
	return {
		baseOf: (speciesId) => megaBases.get(speciesId) ?? asId(baseOf(speciesId)),
		isMega: (speciesId) => megaBases.has(speciesId),
		sameAs,
		megaOfStone: (item) => stones.get(asId(item)),
		megasOfBase: (baseSpecies) =>
			megaRows.filter((row) => megaBases.get(row.id) === asId(baseSpecies)).map((row) => row.id),
	};
};
