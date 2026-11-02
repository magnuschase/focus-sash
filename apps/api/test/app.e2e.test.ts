import type { Server } from 'node:http';
import type { AdminUserPage } from '@focus-sash/contracts';
import { user, type Database } from '@focus-sash/db';
import type { NestExpressApplication } from '@nestjs/platform-express';
import { eq } from 'drizzle-orm';
import request from 'supertest';
import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import { DATABASE } from '../src/database/database.tokens';
import { errorOf } from './apiError';
import { createTestApp } from './createTestApp';

const ORIGIN = 'http://localhost:3000';

describe('REST API (integration)', () => {
	let app: NestExpressApplication;
	let server: Server;

	const signUp = async (email: string) => {
		const response = await request(server)
			.post('/api/auth/sign-up/email')
			.set('Origin', ORIGIN)
			.send({ email, password: 'pikachu123', name: email.split('@')[0] });
		expect(response.status).toBe(200);
		const cookies = response.get('Set-Cookie') ?? [];
		return cookies.map((cookie) => cookie.split(';')[0]).join('; ');
	};

	beforeAll(async () => {
		app = await createTestApp();
		server = app.getHttpServer();
	});

	afterAll(async () => {
		await app?.close();
	});

	it('GET /health is public and echoes the request id', async () => {
		const response = await request(server).get('/api/v1/health').set('X-Request-Id', 'test-req-1');

		expect(response.status).toBe(200);
		expect(response.headers['x-request-id']).toBe('test-req-1');
		expect(response.body).toMatchObject({ status: 'ok', database: 'up' });
	});

	it('answers unknown routes and malformed JSON in the API error format', async () => {
		const notFound = await request(server).get('/api/v1/does-not-exist');
		expect(notFound.status).toBe(404);
		expect(errorOf(notFound)).toMatchObject({ code: 'ROUTE_NOT_FOUND' });

		const invalidJson = await request(server)
			.patch('/api/v1/admin/users/x/role')
			.set('Content-Type', 'application/json')
			.send('{"role":');
		expect(invalidJson.status).toBe(400);
		expect(errorOf(invalidJson)).toMatchObject({ code: 'INVALID_JSON' });
	});

	it('requires a session for /me and returns the signed-up user', async () => {
		const anonymous = await request(server).get('/api/v1/me');
		expect(anonymous.status).toBe(401);
		expect(errorOf(anonymous)).toMatchObject({ code: 'UNAUTHORIZED' });

		const cookie = await signUp('misty@example.com');
		const me = await request(server).get('/api/v1/me').set('Cookie', cookie);
		expect(me.status).toBe(200);
		expect(me.body).toMatchObject({ email: 'misty@example.com', role: 'user' });
	});

	it('restricts /admin/users to admins, paginates and validates the query', async () => {
		const userCookie = await signUp('brock@example.com');
		const forbidden = await request(server).get('/api/v1/admin/users').set('Cookie', userCookie);
		expect(forbidden.status).toBe(403);

		const adminCookie = await signUp('oak@example.com');
		const db = app.get<Database>(DATABASE);
		await db.update(user).set({ role: 'admin' }).where(eq(user.email, 'oak@example.com'));

		const page = await request(server)
			.get('/api/v1/admin/users?page=1&pageSize=2')
			.set('Cookie', adminCookie);
		expect(page.status).toBe(200);
		expect(page.body).toMatchObject({ page: 1, pageSize: 2, total: 3 });
		expect((page.body as AdminUserPage).items).toHaveLength(2);

		const invalid = await request(server)
			.get('/api/v1/admin/users?pageSize=500')
			.set('Cookie', adminCookie);
		expect(invalid.status).toBe(400);
		expect(errorOf(invalid).details).toEqual([
			expect.objectContaining({ location: 'query', field: 'pageSize' }),
		]);
	});

	it('rejects unknown body fields and self-demotion of an admin', async () => {
		const adminCookie = await signUp('elm@example.com');
		const db = app.get<Database>(DATABASE);
		const [admin] = await db
			.update(user)
			.set({ role: 'admin' })
			.where(eq(user.email, 'elm@example.com'))
			.returning();

		const unknownField = await request(server)
			.patch(`/api/v1/admin/users/${admin?.id}/role`)
			.set('Cookie', adminCookie)
			.send({ role: 'admin', status: 'x' });
		expect(unknownField.status).toBe(400);
		expect(errorOf(unknownField).details).toEqual([
			expect.objectContaining({ location: 'body', field: 'status' }),
		]);

		const selfDemotion = await request(server)
			.patch(`/api/v1/admin/users/${admin?.id}/role`)
			.set('Cookie', adminCookie)
			.send({ role: 'user' });
		expect(selfDemotion.status).toBe(409);
		expect(errorOf(selfDemotion).code).toBe('CANNOT_DEMOTE_SELF');
	});
});
