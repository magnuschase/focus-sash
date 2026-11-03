import http, { type Server } from 'node:http';
import type { AddressInfo } from 'node:net';
import type { ImportJob, ImportJobPage, ImportJobReplayPage } from '@focus-sash/contracts';
import { importJobs, type Database } from '@focus-sash/db';
import type { NestExpressApplication } from '@nestjs/platform-express';
import { eq } from 'drizzle-orm';
import request from 'supertest';
import { afterAll, beforeAll, beforeEach, describe, expect, it } from 'vitest';
import { DATABASE } from '../src/database/database.tokens';
import { JOB_PUBLISHER } from '../src/messaging/messaging.tokens';
import { ImportEventsBus } from '../src/modules/imports/import-events.bus';
import { errorOf } from './apiError';
import { signUp } from './auth';
import { createTestApp } from './createTestApp';
import type { FakeJobPublisher } from './fakeJobPublisher';
import { seedSpecies } from './seedSpecies';

const FORMAT = 'gen9championsvgc2026regmc';
const REPLAY = 'https://replay.pokemonshowdown.com/gen9championsvgc2026regmcbo3-2708521668';

describe('imports (integration)', () => {
	let app: NestExpressApplication;
	let server: Server;
	let publisher: FakeJobPublisher;
	let ash: string;
	let gary: string;
	let teamId: string;

	const importReplays = (cookie: string, urls: string[], team = teamId) =>
		request(server)
			.post('/api/v1/imports/showdown/replays')
			.set('Cookie', cookie)
			.send({ teamId: team, urls });

	beforeAll(async () => {
		app = await createTestApp();
		server = app.getHttpServer();
		publisher = app.get<FakeJobPublisher>(JOB_PUBLISHER);
		await seedSpecies(app, [['incineroar', 'Incineroar', 727]]);
		ash = await signUp(server, 'ash@example.com');
		gary = await signUp(server, 'gary@example.com');
		const team = await request(server)
			.post('/api/v1/teams')
			.set('Cookie', ash)
			.send({ formatId: FORMAT, pasteText: 'Incineroar\nAbility: Intimidate\n- Fake Out\n' });
		teamId = (team.body as { id: string }).id;
	});

	beforeEach(() => {
		publisher.publish.mockClear();
	});

	afterAll(async () => {
		await app?.close();
	});

	it('needs a Showdown name to know which side the user played', async () => {
		const response = await importReplays(ash, [REPLAY]);

		expect(response.status).toBe(409);
		expect(errorOf(response).code).toBe('NO_SHOWDOWN_ALIAS');
		expect(publisher.publish).not.toHaveBeenCalled();
	});

	it('points at every entry that is not a replay link', async () => {
		const response = await importReplays(ash, [REPLAY, 'https://pokepast.es/8a4d3c2b1e0f9a77']);

		expect(response.status).toBe(400);
		expect(errorOf(response).details).toEqual([
			expect.objectContaining({ location: 'body', field: 'urls.1' }),
		]);
	});

	it('queues a job for the worker, and more imports behind it', async () => {
		await request(server)
			.post('/api/v1/me/aliases')
			.set('Cookie', ash)
			.send({ platform: 'SHOWDOWN', handle: 'Trainer Red' });

		const response = await importReplays(ash, [REPLAY, `${REPLAY}?p2`]);

		expect(response.status).toBe(202);
		const job = response.body as ImportJob;
		expect(response.headers.location).toBe(`/api/v1/imports/${job.id}`);
		expect(job).toMatchObject({ status: 'QUEUED', kind: 'SHOWDOWN_REPLAYS', total: 1, teamId });
		expect(publisher.publish).toHaveBeenCalledWith('import.showdown', { jobId: job.id });

		const second = await importReplays(ash, [REPLAY]);
		expect(second.status).toBe(202);
		const secondJob = second.body as ImportJob;
		expect(secondJob.status).toBe('QUEUED');
		expect(publisher.publish).toHaveBeenLastCalledWith('import.showdown', { jobId: secondJob.id });

		const list = await request(server).get('/api/v1/imports').set('Cookie', ash);
		expect((list.body as ImportJobPage).items.map((item) => item.id)).toEqual([
			secondJob.id,
			job.id,
		]);

		const queue = await request(server)
			.get('/api/v1/imports?status=QUEUED&status=RUNNING')
			.set('Cookie', ash);
		expect((queue.body as ImportJobPage).total).toBe(2);
		const finished = await request(server)
			.get('/api/v1/imports?status=SUCCEEDED')
			.set('Cookie', ash);
		expect((finished.body as ImportJobPage).items).toEqual([]);
		const unknown = await request(server).get('/api/v1/imports?status=LOST').set('Cookie', ash);
		expect(unknown.status).toBe(400);
	});

	it('lists the replays of an import in order, filtered by status', async () => {
		const [job] = (
			(await request(server).get('/api/v1/imports').set('Cookie', ash)).body as ImportJobPage
		).items;

		const replays = await request(server)
			.get(`/api/v1/imports/${job?.id}/replays`)
			.set('Cookie', ash);
		expect(replays.status).toBe(200);
		expect(replays.body).toEqual({
			items: [{ position: 1, url: REPLAY, status: 'PENDING', error: null, processedAt: null }],
			page: 1,
			pageSize: 20,
			total: 1,
		});

		const failed = await request(server)
			.get(`/api/v1/imports/${job?.id}/replays?status=FAILED`)
			.set('Cookie', ash);
		expect((failed.body as ImportJobReplayPage).total).toBe(0);

		const invalidStatus = await request(server)
			.get(`/api/v1/imports/${job?.id}/replays?status=LOST`)
			.set('Cookie', ash);
		expect(invalidStatus.status).toBe(400);

		const foreign = await request(server)
			.get(`/api/v1/imports/${job?.id}/replays`)
			.set('Cookie', gary);
		expect(foreign.status).toBe(404);
	});

	it('matches each replay to a team by team preview when no team is picked', async () => {
		const response = await request(server)
			.post('/api/v1/imports/showdown/replays')
			.set('Cookie', ash)
			.send({ urls: [REPLAY] });

		expect(response.status).toBe(202);
		expect(response.body as ImportJob).toMatchObject({ status: 'QUEUED', teamId: null, total: 1 });

		// Gary has no team yet, so no replay could find its team.
		const withoutTeams = await request(server)
			.post('/api/v1/imports/showdown/user')
			.set('Cookie', gary)
			.send({ username: 'Trainer Blue', formatId: FORMAT });
		expect(withoutTeams.status).toBe(409);
		expect(errorOf(withoutTeams).code).toBe('NO_TEAMS');
	});

	it("keeps users out of each other's teams and imports", async () => {
		const [job] = (
			(await request(server).get('/api/v1/imports').set('Cookie', ash)).body as ImportJobPage
		).items;

		const foreignJob = await request(server).get(`/api/v1/imports/${job?.id}`).set('Cookie', gary);
		expect(foreignJob.status).toBe(404);

		const foreignTeam = await request(server)
			.post('/api/v1/imports/showdown/user')
			.set('Cookie', gary)
			.send({ teamId, username: 'Trainer Red', formatId: FORMAT });
		expect(foreignTeam.status).toBe(404);
		expect(errorOf(foreignTeam).code).toBe('TEAM_NOT_FOUND');
	});

	it("streams progress of the user's imports, and only theirs, as server-sent events", async () => {
		const jobs = (
			(await request(server).get('/api/v1/imports').set('Cookie', ash)).body as ImportJobPage
		).items;
		const jobId = jobs[0]?.id ?? '';
		const userId = (
			(await request(server).get('/api/v1/me').set('Cookie', ash)).body as { id: string }
		).id;
		await app.listen(0);
		const { port } = app.getHttpServer().address() as AddressInfo;
		const bus = app.get(ImportEventsBus);
		const finishJob = async () => {
			await app
				.get<Database>(DATABASE)
				.update(importJobs)
				.set({ status: 'SUCCEEDED', processed: 1, imported: 1, finishedAt: new Date() })
				.where(eq(importJobs.id, jobId));
			// Someone else's import first: it must not reach this stream.
			bus.emit({ jobId: 'not-for-ash', userId: 'someone-else' });
			// What the RabbitMQ consumer does when the worker announces progress.
			bus.emit({ jobId, userId });
		};

		const { contentType, events } = await new Promise<{
			contentType?: string;
			events: ImportJob[];
		}>((resolve, reject) => {
			let retry: NodeJS.Timeout | undefined;
			const req = http.get(
				{ port, path: '/api/v1/imports/events', headers: { Cookie: ash } },
				(response) => {
					// Change the job until the stream reports it (it may subscribe after the headers).
					retry = setInterval(() => {
						finishJob().catch(reject);
					}, 100);
					let received = '';
					response.setEncoding('utf8');
					response.on('data', (chunk: string) => {
						received += chunk;
						const progress = received
							.split('\n')
							.filter((line) => line.startsWith('data: {'))
							.map((line) => JSON.parse(line.slice('data: '.length)) as ImportJob);
						if (progress.length) {
							// The stream stays open; the client leaves once it has what it waited for.
							clearInterval(retry);
							req.destroy();
							resolve({ contentType: response.headers['content-type'], events: progress });
						}
					});
				}
			);
			req.on('error', (error) => {
				if (!req.destroyed) {
					reject(error);
				}
			});
		});

		expect(contentType).toMatch(/^text\/event-stream/);
		expect(events.length).toBeGreaterThan(0);
		expect(events.every((job) => job.id === jobId && job.status === 'SUCCEEDED')).toBe(true);
	});

	it('still queues the import when the message broker is down', async () => {
		const garyTeam = await request(server)
			.post('/api/v1/teams')
			.set('Cookie', gary)
			.send({ formatId: FORMAT, pasteText: 'Incineroar\n- Fake Out\n' });
		const garyTeamId = (garyTeam.body as { id: string }).id;
		publisher.publish.mockRejectedValueOnce(new Error('connection refused'));

		const response = await request(server)
			.post('/api/v1/imports/showdown/user')
			.set('Cookie', gary)
			.send({ teamId: garyTeamId, username: 'Trainer Blue', formatId: FORMAT });

		// The worker's sweep finds the job in the database.
		expect(response.status).toBe(202);
		const list = await request(server).get('/api/v1/imports').set('Cookie', gary);
		expect((list.body as ImportJobPage).items[0]).toMatchObject({ status: 'QUEUED' });
	});

	it('takes thousands of links in one request and pages through their rows', async () => {
		const urls = Array.from(
			{ length: 2_500 },
			(_, index) =>
				`https://replay.pokemonshowdown.com/gen9championsvgc2026regmc-${2_700_000_000 + index}`
		);

		const response = await importReplays(ash, urls);

		expect(response.status).toBe(202);
		const job = response.body as ImportJob;
		expect(job).toMatchObject({ status: 'QUEUED', total: 2_500 });
		const lastPage = await request(server)
			.get(`/api/v1/imports/${job.id}/replays?page=25&pageSize=100`)
			.set('Cookie', ash);
		const { items, total } = lastPage.body as ImportJobReplayPage;
		expect(total).toBe(2_500);
		expect(items.at(-1)).toMatchObject({ position: 2_500, url: urls.at(-1), status: 'PENDING' });
	});
});
