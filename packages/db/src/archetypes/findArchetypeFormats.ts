import { asc, inArray } from 'drizzle-orm';
import { archetypeFormats } from '../schema';
import type { DatabaseExecutor } from '../matches/DatabaseExecutor.type';

/** The formats the archetypes are restricted to, by archetype; none for one of every format. */
export const findArchetypeFormats = async (db: DatabaseExecutor, archetypeIds: string[]) => {
	const formats = new Map<string, string[]>();
	if (!archetypeIds.length) {
		return formats;
	}
	const rows = await db
		.select()
		.from(archetypeFormats)
		.where(inArray(archetypeFormats.archetypeId, archetypeIds))
		.orderBy(asc(archetypeFormats.formatId));
	rows.forEach(({ archetypeId, formatId }) =>
		formats.set(archetypeId, [...(formats.get(archetypeId) ?? []), formatId])
	);
	return formats;
};
