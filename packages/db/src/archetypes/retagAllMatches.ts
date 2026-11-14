import { matches } from '../schema';
import type { Database } from '../client';
import { retagMatches } from './retagMatches';

/**
 * Tags every match again, one user's matches at a time (each in a transaction of its own): after
 * the dex changed what a Pokémon counts as. Returns how many users' matches it tagged.
 */
export const retagAllMatches = async (db: Database) => {
	const owners = await db.selectDistinct({ userId: matches.userId }).from(matches);
	for (const { userId } of owners) {
		// eslint-disable-next-line no-await-in-loop -- one user after another, each in its own transaction
		await db.transaction((tx) => retagMatches(tx, { userId }));
	}
	return owners.length;
};
