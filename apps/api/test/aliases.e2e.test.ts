import type { Server } from 'node:http';
import type { PlayerAlias } from '@focus-sash/contracts';
import type { NestExpressApplication } from '@nestjs/platform-express';
import request from 'supertest';
import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import { errorOf } from './apiError';
import { signUp } from './auth';
import { createTestApp } from './createTestApp';

describe('player aliases (integration)', () => {
	let app: NestExpressApplication;
	let server: Server;
	let ash: string;
	let gary: string;

	beforeAll(async () => {
		app = await createTestApp();
		server = app.getHttpServer();
		ash = await signUp(server, 'ash@example.com');
		gary = await signUp(server, 'gary@example.com');
	});

	afterAll(async () => {
		await app?.close();
	});

	it('manages player aliases with duplicate protection', async () => {
		const created = await request(server)
			.post('/api/v1/me/aliases')
			.set('Cookie', ash)
			.send({ platform: 'SHOWDOWN', handle: 'AshKetchum' });
		expect(created.status).toBe(201);

		const duplicate = await request(server)
			.post('/api/v1/me/aliases')
			.set('Cookie', ash)
			.send({ platform: 'SHOWDOWN', handle: 'ashketchum' });
		expect(duplicate.status).toBe(409);
		expect(errorOf(duplicate).code).toBe('ALIAS_EXISTS');

		const list = await request(server).get('/api/v1/me/aliases').set('Cookie', ash);
		expect((list.body as PlayerAlias[]).map((alias) => alias.handle)).toEqual(['AshKetchum']);

		const foreignDelete = await request(server)
			.delete(`/api/v1/me/aliases/${(created.body as PlayerAlias).id}`)
			.set('Cookie', gary);
		expect(foreignDelete.status).toBe(404);
		const removed = await request(server)
			.delete(`/api/v1/me/aliases/${(created.body as PlayerAlias).id}`)
			.set('Cookie', ash);
		expect(removed.status).toBe(204);
	});
});
