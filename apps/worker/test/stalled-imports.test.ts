import {
	createDatabase,
	importJobs,
	runMigrations,
	teams,
	user,
	type Database,
	type IDatabaseConnection,
} from '@focus-sash/db';
import type { PinoLogger } from 'nestjs-pino';
import { afterAll, beforeAll, describe, expect, inject, it, vi } from 'vitest';
import { ImportsRepository } from '../src/imports/imports.repository';
import { STALLED_AFTER_MS, StalledImportsJob } from '../src/imports/stalled-imports.job';
import type { IEventPublisher } from '../src/messaging/EventPublisher.interface';

const NOW = new Date('2026-11-03T12:00:00Z');
const minutesAgo = (minutes: number) => new Date(NOW.getTime() - minutes * 60_000);

describe('stalled imports (integration)', () => {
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

	it('fails imports that stopped making progress and leaves recent ones alone', async () => {
		const job = (userId: string, status: 'QUEUED' | 'RUNNING', minutes: number) => ({
			userId,
			status,
			createdAt: minutesAgo(minutes),
			startedAt: status === 'RUNNING' ? minutesAgo(minutes) : null,
		});
		const owners = ['stalled-queued', 'stalled-running', 'fresh-running'];
		const teamIds = await Promise.all(
			owners.map(async (id) => {
				await db.insert(user).values({ id, name: id, email: `${id}@example.com` });
				const [team] = await db
					.insert(teams)
					.values({ userId: id, formatId: 'gen9championsvgc2026regmc', name: 'Team' })
					.returning({ id: teams.id });
				return team?.id ?? '';
			})
		);
		const stalledMinutes = STALLED_AFTER_MS / 60_000 + 1;
		await db.insert(importJobs).values(
			[
				job('stalled-queued', 'QUEUED', stalledMinutes),
				job('stalled-running', 'RUNNING', stalledMinutes),
				job('fresh-running', 'RUNNING', 1),
			].map((values, index) => ({
				...values,
				teamId: teamIds[index] ?? '',
				kind: 'SHOWDOWN_REPLAYS' as const,
				payload: { urls: [] },
			}))
		);
		const events = { publish: vi.fn<IEventPublisher['publish']>(() => Promise.resolve()) };
		const logger = { warn: vi.fn() } as unknown as PinoLogger;

		await new StalledImportsJob(
			new ImportsRepository(db),
			events,
			{ now: () => NOW },
			logger
		).failStalledImports();

		const rows = await db.select().from(importJobs);
		const statusOf = (userId: string) => rows.find((row) => row.userId === userId);
		expect(statusOf('stalled-queued')).toMatchObject({ status: 'FAILED', finishedAt: NOW });
		expect(statusOf('stalled-running')?.errors).toEqual([
			expect.objectContaining({ code: 'IMPORT_INTERRUPTED' }),
		]);
		expect(statusOf('fresh-running')?.status).toBe('RUNNING');
		expect(events.publish).toHaveBeenCalledTimes(2);
	});
});
