import {
	createDatabase,
	runMigrations,
	user,
	type Database,
	type IDatabaseConnection,
} from '@focus-sash/db';
import { like } from 'drizzle-orm';
import type { PinoLogger } from 'nestjs-pino';
import { afterAll, beforeAll, describe, expect, inject, it, vi } from 'vitest';
import { AccountsRepository } from '../src/accounts/accounts.repository';
import { UnconfirmedAccountsJob } from '../src/accounts/unconfirmed-accounts.job';

const NOW = new Date('2026-12-07T03:30:00Z');
const daysAgo = (days: number) => new Date(NOW.getTime() - days * 24 * 60 * 60 * 1000);

describe('deleting unconfirmed accounts (integration)', () => {
	let connection: IDatabaseConnection;
	let db: Database;

	beforeAll(async () => {
		connection = createDatabase(inject('databaseUrl'));
		db = connection.db;
		await runMigrations(db);
	});

	afterAll(async () => {
		await connection?.pool.end();
	});

	it('deletes only the ones left unconfirmed for a week', async () => {
		const account = (id: string, values: Partial<typeof user.$inferInsert>) => ({
			id: `unconfirmed-${id}`,
			name: id,
			email: `${id}@unconfirmed.test`,
			...values,
		});
		await db
			.insert(user)
			.values([
				account('old', { createdAt: daysAgo(7.1) }),
				account('recent', { createdAt: daysAgo(6.9) }),
				account('confirmed', { createdAt: daysAgo(30), emailVerified: true }),
				account('deactivated', { createdAt: daysAgo(30), banned: true }),
				account('admin', { createdAt: daysAgo(30), role: 'admin' }),
			]);
		const logger = { info: vi.fn(), warn: vi.fn() } as unknown as PinoLogger;

		await new UnconfirmedAccountsJob(
			new AccountsRepository(db),
			{ now: () => NOW },
			logger
		).deleteDaily();

		const left = await db.select().from(user).where(like(user.email, '%@unconfirmed.test'));
		expect(left.map(({ name }) => name).sort()).toEqual([
			'admin',
			'confirmed',
			'deactivated',
			'recent',
		]);
	});
});
