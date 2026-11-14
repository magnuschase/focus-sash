import { Inject, Injectable } from '@nestjs/common';
import {
	retagAllMatches,
	upsertItems,
	upsertMoves,
	upsertSpecies,
	type Database,
} from '@focus-sash/db';
import type { IItemRecord, IMoveRecord, ISpeciesRecord } from '@focus-sash/integrations';
import { DATABASE } from '../database/database.tokens';

@Injectable()
export class DexRepository {
	constructor(@Inject(DATABASE) private readonly db: Database) {}

	/**
	 * Stores the dex as the source has it now and tags every match again, as a species may count as
	 * another one now; returns how many of each it stored.
	 */
	async saveDex(dex: { species: ISpeciesRecord[]; items: IItemRecord[]; moves: IMoveRecord[] }) {
		const saved = {
			species: await upsertSpecies(this.db, dex.species),
			items: await upsertItems(this.db, dex.items),
			moves: await upsertMoves(this.db, dex.moves),
		};
		await retagAllMatches(this.db);
		return saved;
	}
}
