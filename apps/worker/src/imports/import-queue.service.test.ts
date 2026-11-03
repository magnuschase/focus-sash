import type { PinoLogger } from 'nestjs-pino';
import { describe, expect, it, vi } from 'vitest';
import { ImportQueue } from './import-queue.service';
import type { ImportJobRecord, ImportsRepository } from './imports.repository';
import type { ShowdownImportService } from './showdown-import.service';

const job = (id: string) => ({ id, userId: 'ash' }) as ImportJobRecord;

/** A deferred run, so tests decide when each import finishes. */
const createRuns = () => {
	const finishers = new Map<string, () => void>();
	const started: string[] = [];
	const run = vi.fn(
		(claimed: ImportJobRecord) =>
			new Promise<void>((resolve) => {
				started.push(claimed.id);
				finishers.set(claimed.id, resolve);
			})
	);
	return { run, started, finish: (id: string) => finishers.get(id)?.() };
};

const setup = (queued: string[]) => {
	const runs = createRuns();
	const claimNextJob = vi.fn(() => {
		const next = queued.shift();
		return Promise.resolve(next ? job(next) : null);
	});
	const queue = new ImportQueue(
		{ claimNextJob } as unknown as ImportsRepository,
		{ run: runs.run } as unknown as ShowdownImportService,
		{ now: () => new Date('2026-11-03T12:00:00Z') },
		{ error: vi.fn() } as unknown as PinoLogger
	);
	return { queue, runs, claimNextJob, queued };
};

describe('ImportQueue', () => {
	it("runs a user's imports one at a time, including one queued while it works", async () => {
		const { queue, runs, queued } = setup(['first']);

		queue.wake('ash');
		await vi.waitFor(() => expect(runs.started).toEqual(['first']));
		queued.push('second');
		queue.wake('ash');
		await Promise.resolve();
		expect(runs.started).toEqual(['first']);

		runs.finish('first');
		await vi.waitFor(() => expect(runs.started).toEqual(['first', 'second']));
		runs.finish('second');
	});

	it('checks the queue again when woken after its last check', async () => {
		const { queue, runs, claimNextJob, queued } = setup([]);

		queue.wake('ash');
		// Woken before the empty claim has resolved: the job queued meanwhile still runs.
		queued.push('late');
		queue.wake('ash');

		await vi.waitFor(() => expect(runs.started).toEqual(['late']));
		runs.finish('late');
		await vi.waitFor(() => expect(claimNextJob).toHaveBeenCalledTimes(3));
	});

	it('works through different users side by side', async () => {
		const { queue, runs, queued } = setup(['ash-job', 'gary-job']);

		queue.wake('ash');
		queue.wake('gary');

		await vi.waitFor(() => expect(runs.started).toEqual(['ash-job', 'gary-job']));
		expect(queued).toEqual([]);
		runs.finish('ash-job');
		runs.finish('gary-job');
	});
});
