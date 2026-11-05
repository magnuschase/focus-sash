import { and, eq, inArray, isNull, or, sql } from 'drizzle-orm';
import { archetypes } from '../schema';
import type { DatabaseExecutor } from '../matches/DatabaseExecutor.type';

/**
 * The ids of the archetypes with these names a user has in a format (presets or their own,
 * whatever the case), adding a tag given by hand only for each name they have none of yet. Names
 * longer than an archetype's are cut.
 */
export const findOrCreateTags = async (
	db: DatabaseExecutor,
	{ userId, formatId }: { userId: string; formatId: string },
	names: string[]
) => {
	// Archetype names have at most 40 characters.
	const wanted = [
		...new Map(
			names.map((name) => name.trim().slice(0, 40)).map((name) => [name.toLowerCase(), name])
		).values(),
	].filter(Boolean);
	if (!wanted.length) {
		return [];
	}
	const found = await db
		.select({ id: archetypes.id, name: archetypes.name })
		.from(archetypes)
		.where(
			and(
				eq(archetypes.formatId, formatId),
				or(isNull(archetypes.userId), eq(archetypes.userId, userId)),
				inArray(
					sql`lower(${archetypes.name})`,
					wanted.map((name) => name.toLowerCase())
				)
			)
		);
	const missing = wanted.filter(
		(name) => !found.some((archetype) => archetype.name.toLowerCase() === name.toLowerCase())
	);
	const created = missing.length
		? await db
				.insert(archetypes)
				.values(missing.map((name) => ({ userId, formatId, name, tagThreshold: null })))
				.returning({ id: archetypes.id })
		: [];
	return [...found, ...created].map((row) => row.id);
};
