import { compare } from 'fast-json-patch';
import { desc, eq } from 'drizzle-orm';
import { matchRevisions, matches } from '../schema';
import type { DatabaseExecutor } from './DatabaseExecutor.type';
import { loadMatchSnapshot } from './loadMatchSnapshot';

export interface IRecordMatchRevision {
	matchId: string;
	source: (typeof matchRevisions.$inferInsert)['source'];
	authorId?: string | null;
}

/**
 * Stores the match as it is now under its current `version`, with a JSON Patch from the previous
 * revision. Call it in the transaction that changed the match, after bumping the version.
 */
export const recordMatchRevision = async (
	db: DatabaseExecutor,
	{ matchId, source, authorId = null }: IRecordMatchRevision
) => {
	const [current] = await db
		.select({ version: matches.version })
		.from(matches)
		.where(eq(matches.id, matchId))
		.limit(1);
	const snapshot = await loadMatchSnapshot(db, matchId);
	if (!current || !snapshot) {
		throw new Error(`Match ${matchId} not found`);
	}
	const [previous] = await db
		.select({ snapshot: matchRevisions.snapshot })
		.from(matchRevisions)
		.where(eq(matchRevisions.matchId, matchId))
		.orderBy(desc(matchRevisions.revision))
		.limit(1);

	await db.insert(matchRevisions).values({
		matchId,
		revision: current.version,
		source,
		authorId,
		snapshot,
		diff: previous ? compare(previous.snapshot, snapshot) : null,
	});
};
