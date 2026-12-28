import { and, eq, inArray, isNull, sql } from 'drizzle-orm';
import { archetypes } from '../schema';
import type { DatabaseExecutor } from '../matches/DatabaseExecutor.type';
import { findArchetypeFormats } from './findArchetypeFormats';

/**
 * An owner's archetypes (the presets without one) with these names, whatever the case, by name in
 * lower case, each with the formats it is restricted to.
 */
export const findArchetypesNamed = async (
	db: DatabaseExecutor,
	ownerId: string | null,
	names: string[]
) => {
	const named = new Map<string, Array<{ id: string; formatIds: string[] }>>();
	if (!names.length) {
		return named;
	}
	const rows = await db
		.select({ id: archetypes.id, name: archetypes.name })
		.from(archetypes)
		.where(
			and(
				ownerId === null ? isNull(archetypes.userId) : eq(archetypes.userId, ownerId),
				inArray(
					sql`lower(${archetypes.name})`,
					names.map((name) => name.toLowerCase())
				)
			)
		);
	const formats = await findArchetypeFormats(
		db,
		rows.map((row) => row.id)
	);
	rows.forEach(({ id, name }) => {
		const key = name.toLowerCase();
		named.set(key, [...(named.get(key) ?? []), { id, formatIds: formats.get(id) ?? [] }]);
	});
	return named;
};
