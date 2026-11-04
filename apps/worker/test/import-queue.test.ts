import { and, asc, eq } from 'drizzle-orm';
import {
	createDatabase,
	importJobReplays,
	importJobs,
	playerAliases,
	runMigrations,
	teams,
	user,
	type Database,
	type IDatabaseConnection,
} from '@focus-sash/db';
import { HttpError, replayUrl, type IReplayRef } from '@focus-sash/integrations';
import type { PinoLogger } from 'nestjs-pino';
import { afterAll, beforeAll, beforeEach, describe, expect, inject, it, vi } from 'vitest';
import { MAX_ATTEMPTS, STALLED_AFTER_MS, ImportQueueJob } from '../src/imports/import-queue.job';
import type { ImportJobRunner } from '../src/imports/import-job-runner.service';
import { ImportQueue } from '../src/imports/import-queue.service';
import { ImportsRepository } from '../src/imports/imports.repository';
import { ShowdownImportService } from '../src/imports/showdown-import.service';
import type { IShowdownSource } from '../src/imports/ShowdownSource.interface';
import type { IEventPublisher } from '../src/messaging/EventPublisher.interface';
import { loadReplayFixture } from './loadReplayFixture';

const START = new Date('2026-11-03T12:00:00Z');
const RED = 'queue-red';
const FIXTURES = new Map(
	(['bo3-game1', 'bo3-game2', 'bo3-game3'] as const).map((name) => {
		const replay = loadReplayFixture(name);
		return [replay.id, replay];
	})
);
const fixtureUrl = (name: Parameters<typeof loadReplayFixture>[0]) =>
	replayUrl({ id: loadReplayFixture(name).id, password: null });
const G1 = fixtureUrl('bo3-game1');
const G2 = fixtureUrl('bo3-game2');
const G3 = fixtureUrl('bo3-game3');
/** Not a fixture: importing it again would fail with REPLAY_NOT_FOUND. */
const GONE = replayUrl({ id: 'gen9championsvgc2026regmc-1', password: null });

const fetchReplay = vi.fn<IShowdownSource['fetchReplay']>((ref: IReplayRef) => {
	const replay = FIXTURES.get(ref.id);
	return replay ? Promise.resolve(replay) : Promise.reject(new HttpError(replayUrl(ref), 404));
});
const events = { publish: vi.fn<IEventPublisher['publish']>(() => Promise.resolve()) };
const logger = { info: vi.fn(), warn: vi.fn(), error: vi.fn() } as unknown as PinoLogger;

describe('import queue (integration)', () => {
	let connection: IDatabaseConnection;
	let db: Database;
	let repository: ImportsRepository;
	let queue: ImportQueue;
	let sweeper: ImportQueueJob;
	let teamId: string;
	let now = START;
	/** Every reading moves the clock a second on, so the order of runs shows in their timestamps. */
	const clock = {
		now: () => {
			now = new Date(now.getTime() + 1000);
			return now;
		},
	};
	const minutesAgo = (minutes: number) => new Date(now.getTime() - minutes * 60_000);

	const queueJob = async (
		urls: string[],
		values: Partial<typeof importJobs.$inferInsert> = {}
	): Promise<string> => {
		const [job] = await db
			.insert(importJobs)
			.values({ userId: RED, teamId, kind: 'SHOWDOWN_REPLAYS', total: urls.length, ...values })
			.returning({ id: importJobs.id });
		const jobId = job?.id ?? '';
		await db
			.insert(importJobReplays)
			.values(urls.map((url, index) => ({ jobId, position: index + 1, url })));
		return jobId;
	};

	const jobOf = async (jobId: string) => {
		const [job] = await db.select().from(importJobs).where(eq(importJobs.id, jobId));
		if (!job) {
			throw new Error(`No import job ${jobId}`);
		}
		return job;
	};

	beforeAll(async () => {
		connection = createDatabase(inject('databaseUrl'));
		db = connection.db;
		await runMigrations(db);
		repository = new ImportsRepository(db);
		const service = new ShowdownImportService(
			repository,
			{ fetchReplay, searchReplays: vi.fn() },
			events,
			clock,
			logger
		);
		// Only Showdown imports here: the runner hands every job to the Showdown import.
		const runner = {
			run: (job: Parameters<ImportJobRunner['run']>[0]) => service.run(job),
		} as unknown as ImportJobRunner;
		queue = new ImportQueue(repository, runner, clock, logger);
		sweeper = new ImportQueueJob(repository, queue, events, clock, logger);

		await db.insert(user).values({ id: RED, name: RED, email: `${RED}@example.com` });
		const [team] = await db
			.insert(teams)
			.values({ userId: RED, formatId: 'gen9championsvgc2026regmc', name: 'Team' })
			.returning({ id: teams.id });
		teamId = team?.id ?? '';
		await db
			.insert(playerAliases)
			.values({ userId: RED, platform: 'SHOWDOWN', handle: 'Trainer Red' });
	});

	beforeEach(() => {
		vi.clearAllMocks();
	});

	afterAll(async () => {
		await connection?.pool.end();
	});

	it('starts the oldest queued import, and none while another one runs', async () => {
		const older = await queueJob([G1], { createdAt: minutesAgo(10) });
		const newer = await queueJob([G1], { createdAt: minutesAgo(5) });

		const first = await repository.claimNextJob(RED, START);
		expect(first).toMatchObject({ id: older, status: 'RUNNING', attempts: 1, heartbeatAt: START });
		expect(await repository.claimNextJob(RED, START)).toBeNull();
		expect(await repository.findWaitingUsers()).not.toContain(RED);

		await repository.finishJob({ id: older, attempts: 1 }, 'SUCCEEDED', START);
		expect(await repository.findWaitingUsers()).toContain(RED);
		const second = await repository.claimNextJob(RED, START);
		expect(second?.id).toBe(newer);
		await repository.finishJob({ id: newer, attempts: 1 }, 'SUCCEEDED', START);
	});

	it("runs a user's imports one after another, oldest first", async () => {
		const first = await queueJob([G1], { createdAt: minutesAgo(3) });
		const second = await queueJob([G2], { createdAt: minutesAgo(2) });

		queue.wake(RED);
		// Woken again while it works: no second run starts next to the first.
		queue.wake(RED);
		await vi.waitFor(async () => expect((await jobOf(second)).status).toBe('SUCCEEDED'), {
			timeout: 10_000,
		});

		const [one, two] = await Promise.all([jobOf(first), jobOf(second)]);
		expect(one).toMatchObject({ status: 'SUCCEEDED', imported: 1 });
		expect(two).toMatchObject({ status: 'SUCCEEDED', imported: 1 });
		expect(one.finishedAt?.getTime()).toBeLessThan(two.startedAt?.getTime() ?? 0);
	});

	it('takes back an import whose worker died and resumes it where it stopped', async () => {
		const startedAt = minutesAgo(10);
		const jobId = await queueJob([GONE, G3], {
			status: 'RUNNING',
			attempts: 1,
			startedAt,
			heartbeatAt: minutesAgo(STALLED_AFTER_MS / 60_000 + 1),
			processed: 1,
			imported: 1,
		});
		const processedAt = minutesAgo(9);
		await db
			.update(importJobReplays)
			.set({ status: 'IMPORTED', processedAt })
			.where(and(eq(importJobReplays.jobId, jobId), eq(importJobReplays.position, 1)));

		await sweeper.sweep();
		await vi.waitFor(async () => expect((await jobOf(jobId)).status).toBe('SUCCEEDED'), {
			timeout: 10_000,
		});

		expect(await jobOf(jobId)).toMatchObject({
			attempts: 2,
			startedAt,
			processed: 2,
			imported: 2,
			failed: 0,
		});
		const rows = await db
			.select()
			.from(importJobReplays)
			.where(eq(importJobReplays.jobId, jobId))
			.orderBy(asc(importJobReplays.position));
		expect(
			rows.map((row) => [row.status, row.processedAt?.getTime() === processedAt.getTime()])
		).toEqual([
			['IMPORTED', true],
			['IMPORTED', false],
		]);
		expect(events.publish).toHaveBeenCalledWith('import.progress', { jobId, userId: RED });
	});

	it('fails an import that keeps getting interrupted', async () => {
		const jobId = await queueJob([G3], {
			status: 'RUNNING',
			attempts: MAX_ATTEMPTS,
			heartbeatAt: minutesAgo(STALLED_AFTER_MS / 60_000 + 1),
		});

		await sweeper.sweep();

		expect(await jobOf(jobId)).toMatchObject({
			status: 'FAILED',
			errorCode: 'IMPORT_INTERRUPTED',
		});
		expect(events.publish).toHaveBeenCalledWith('import.progress', { jobId, userId: RED });
	});

	it('lets a run that lost its import to another worker change nothing', async () => {
		const jobId = await queueJob([G3]);
		const claimed = await repository.claimNextJob(RED, START);
		expect(claimed?.id).toBe(jobId);
		// Another worker took it over after a stall and claimed it as its second run.
		await db.update(importJobs).set({ attempts: 2 }).where(eq(importJobs.id, jobId));

		expect(await repository.touchJob(jobId, 1, START)).toBe(false);
		await repository.finishJob({ id: jobId, attempts: 1 }, 'FAILED', START);
		expect((await jobOf(jobId)).status).toBe('RUNNING');
		expect(await repository.touchJob(jobId, 2, START)).toBe(true);
	});
});
