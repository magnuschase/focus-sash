import { eq, inArray } from 'drizzle-orm';
import {
	createDatabase,
	items,
	moves,
	runMigrations,
	species,
	type Database,
	type IDatabaseConnection,
} from '@focus-sash/db';
import type { IItemRecord, IMoveRecord, ISpeciesRecord } from '@focus-sash/integrations';
import type { PinoLogger } from 'nestjs-pino';
import { afterAll, beforeAll, describe, expect, inject, it, vi } from 'vitest';
import { DexSyncJob } from '../src/dex/dex-sync.job';
import { DexRepository } from '../src/dex/dex.repository';
import type { IDexSource } from '../src/dex/DexSource.interface';

const mon = (id: string, name: string): ISpeciesRecord => ({
	id,
	num: 9000,
	name,
	baseSpecies: name,
	forme: null,
	types: ['Ghost'],
	spriteId: id,
	isMega: false,
	sameAs: id,
	outOfBattle: null,
	isCosmetic: false,
	abilities: ['Cursed Body'],
	isNonstandard: null,
});
const item: IItemRecord = {
	id: 'dexsyncstone',
	num: 9000,
	name: 'Dexsyncite',
	spriteNum: 0,
	megaEvolvesTo: null,
	champions: true,
	isNonstandard: null,
};
const move: IMoveRecord = {
	id: 'dexsyncbeam',
	num: 9000,
	name: 'Dexsync Beam',
	type: 'Ghost',
	category: 'Special',
	isNonstandard: null,
};

describe('weekly dex sync (integration)', () => {
	let connection: IDatabaseConnection;
	let db: Database;
	let source: IDexSource;
	const info = vi.fn();
	const warn = vi.fn();
	const logger = { info, warn } as unknown as PinoLogger;

	beforeAll(async () => {
		connection = createDatabase(inject('databaseUrl'));
		db = connection.db;
		await runMigrations(db);
		source = {
			species: () => Promise.resolve([mon('dexsyncmon', 'Dexsyncmon')]),
			items: () => Promise.resolve([item]),
			moves: () => Promise.resolve([move]),
		};
	});

	afterAll(async () => {
		await connection?.pool.end();
	});

	it('stores the dex as the source has it, and updates what changed the week after', async () => {
		const job = new DexSyncJob(new DexRepository(db), source, logger);
		expect(await job.sync()).toEqual({ species: 1, items: 1, moves: 1 });

		source.species = () => Promise.resolve([mon('dexsyncmon', 'Dexsyncmon Renamed')]);
		await job.syncWeekly();
		const [stored] = await db.select().from(species).where(eq(species.id, 'dexsyncmon'));
		expect(stored?.name).toBe('Dexsyncmon Renamed');
		expect(info).toHaveBeenCalled();
		const [storedItem] = await db.select().from(items).where(eq(items.id, item.id));
		const storedMoves = await db
			.select()
			.from(moves)
			.where(inArray(moves.id, [move.id]));
		expect([storedItem?.champions, storedMoves.length]).toEqual([true, 1]);
	});

	it('logs a failed sync and waits for the next week', async () => {
		source.moves = () => Promise.reject(new Error('Showdown is down'));
		const job = new DexSyncJob(new DexRepository(db), source, logger);
		await expect(job.syncWeekly()).resolves.toBeUndefined();
		expect(warn).toHaveBeenCalled();
	});
});
