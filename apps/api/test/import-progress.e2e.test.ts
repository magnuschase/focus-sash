import http from 'node:http';
import type { AddressInfo } from 'node:net';
import { AmqpConnection } from '@golevelup/nestjs-rabbitmq';
import {
	EXCHANGE,
	ROUTING_KEY,
	type ImportJob,
	type ImportProgressEvent,
} from '@focus-sash/contracts';
import { importJobs, type Database } from '@focus-sash/db';
import type { NestExpressApplication } from '@nestjs/platform-express';
import request from 'supertest';
import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import { DATABASE } from '../src/database/database.tokens';
import { signUp } from './auth';
import { createTestApp } from './createTestApp';
import { seedSpecies } from './seedSpecies';

const FORMAT = 'gen9championsvgc2026regmc';

/** Collects the import jobs of `progress` events from the SSE stream until `until` returns true. */
const readProgress = (port: number, cookie: string, until: (jobs: ImportJob[]) => boolean) =>
	new Promise<ImportJob[]>((resolve, reject) => {
		const req = http.get(
			{ port, path: '/api/v1/imports/events', headers: { Cookie: cookie } },
			(response) => {
				let received = '';
				response.setEncoding('utf8');
				response.on('data', (chunk: string) => {
					received += chunk;
					const jobs = received
						.split('\n')
						.filter((line) => line.startsWith('data: {'))
						.map((line) => JSON.parse(line.slice('data: '.length)) as ImportJob);
					if (until(jobs)) {
						req.destroy();
						resolve(jobs);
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

describe('import progress over RabbitMQ (integration)', () => {
	let app: NestExpressApplication;

	beforeAll(async () => {
		app = await createTestApp({ rabbitmq: true });
		await seedSpecies(app, [['incineroar', 'Incineroar', 727]]);
	});

	afterAll(async () => {
		await app?.close();
	});

	// Regression: the global auth guard and exception filter used to treat the message as an HTTP
	// request, so the consumer failed on every event and RabbitMQ redelivered them in a loop.
	it("delivers the worker's progress events to the owner's stream", async () => {
		const server = app.getHttpServer();
		const cookie = await signUp(server, 'misty@example.com');
		const userId = (
			(await request(server).get('/api/v1/me').set('Cookie', cookie)).body as {
				id: string;
			}
		).id;
		const team = await request(server)
			.post('/api/v1/teams')
			.set('Cookie', cookie)
			.send({ formatId: FORMAT, pasteText: 'Incineroar\n- Fake Out\n' });
		const [job] = await app
			.get<Database>(DATABASE)
			.insert(importJobs)
			.values({
				userId,
				teamId: (team.body as { id: string }).id,
				kind: 'SHOWDOWN_REPLAYS',
				status: 'RUNNING',
				total: 2,
				processed: 1,
				imported: 1,
			})
			.returning({ id: importJobs.id });
		const jobId = job?.id ?? '';

		await app.listen(0);
		const { port } = app.getHttpServer().address() as AddressInfo;
		const amqp = app.get(AmqpConnection);
		const event: ImportProgressEvent = { jobId, userId };
		// What the worker publishes after each replay; repeated until the API's queue is bound.
		const publishing = setInterval(() => {
			amqp.publish(EXCHANGE.Events, ROUTING_KEY.ImportProgress, event).catch(() => undefined);
		}, 200);

		try {
			const jobs = await readProgress(port, cookie, (received) => received.length > 0);
			expect(jobs[0]).toMatchObject({ id: jobId, status: 'RUNNING', processed: 1, total: 2 });
		} finally {
			clearInterval(publishing);
		}
	});
});
