import { and, eq, inArray, isNull, or, sql } from 'drizzle-orm';
import { findFreeFormats } from '@focus-sash/contracts';
import { archetypeFormats, archetypes } from '../schema';
import type { DatabaseExecutor } from '../matches/DatabaseExecutor.type';
import { archetypeAppliesTo } from './archetypeAppliesTo';
import { findArchetypesNamed } from './findArchetypesNamed';
import { lockArchetypeNames } from './lockArchetypeNames';

/**
 * The ids of the archetypes with these names that apply to a format (presets or the user's own,
 * whatever the case), adding a tag given by hand only for each name without one. A new tag applies to
 * every format, or to this one only when the user has the name in others already. Names longer than
 * an archetype's are cut. Call it in a transaction.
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
	const find = async () => {
		const found = await db
			.select({ id: archetypes.id, name: archetypes.name })
			.from(archetypes)
			.where(
				and(
					archetypeAppliesTo(formatId),
					or(isNull(archetypes.userId), eq(archetypes.userId, userId)),
					inArray(
						sql`lower(${archetypes.name})`,
						wanted.map((name) => name.toLowerCase())
					)
				)
			);
		const known = new Set(found.map((archetype) => archetype.name.toLowerCase()));
		return {
			ids: found.map((archetype) => archetype.id),
			missing: wanted.filter((name) => !known.has(name.toLowerCase())),
		};
	};
	const before = await find();
	if (!before.missing.length) {
		return before.ids;
	}
	await lockArchetypeNames(db, userId);
	// Another transaction may have added them meanwhile.
	const { ids, missing } = await find();
	if (!missing.length) {
		return ids;
	}
	const elsewhere = await findArchetypesNamed(db, userId, missing);
	const created = await db
		.insert(archetypes)
		.values(missing.map((name) => ({ userId, name, tagThreshold: null })))
		.returning({ id: archetypes.id, name: archetypes.name });
	const restrictions = created.flatMap(({ id, name }) =>
		findFreeFormats(
			formatId,
			[],
			(elsewhere.get(name.toLowerCase()) ?? []).map((archetype) => archetype.formatIds)
		).map((restrictedTo) => ({ archetypeId: id, formatId: restrictedTo }))
	);
	if (restrictions.length) {
		await db.insert(archetypeFormats).values(restrictions);
	}
	return [...ids, ...created.map((row) => row.id)];
};
