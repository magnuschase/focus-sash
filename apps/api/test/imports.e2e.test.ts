import type { Server } from 'node:http';
import type { ImportJob, ImportJobPage } from '@focus-sash/contracts';
import type { NestExpressApplication } from '@nestjs/platform-express';
import request from 'supertest';
import { afterAll, beforeAll, beforeEach, describe, expect, it } from 'vitest';
import { JOB_PUBLISHER } from '../src/messaging/messaging.tokens';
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

	it('queues a job for the worker and allows one running import at a time', async () => {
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
		expect(second.status).toBe(409);
		expect(errorOf(second).code).toBe('IMPORT_IN_PROGRESS');

		const list = await request(server).get('/api/v1/imports').set('Cookie', ash);
		expect((list.body as ImportJobPage).items.map((item) => item.id)).toEqual([job.id]);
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

	it('marks the job failed when the queue is down', async () => {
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

		expect(response.status).toBe(503);
		expect(errorOf(response).code).toBe('QUEUE_UNAVAILABLE');
		const list = await request(server).get('/api/v1/imports').set('Cookie', gary);
		expect((list.body as ImportJobPage).items[0]).toMatchObject({ status: 'FAILED' });
	});
});
