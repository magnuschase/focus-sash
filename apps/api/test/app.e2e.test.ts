import { once } from 'node:events';
import type { Server } from 'node:http';
import type { AddressInfo } from 'node:net';
import type { AdminUserPage } from '@focus-sash/contracts';
import type { NestExpressApplication } from '@nestjs/platform-express';
import request from 'supertest';
import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import { errorOf } from './apiError';
import { ORIGIN, promoteToAdmin, signUp as signUpAs } from './auth';
import { createOpenApiDocument } from '../src/common/openapi/setupOpenApi';
import { createTestApp } from './createTestApp';

describe('REST API (integration)', () => {
	let app: NestExpressApplication;
	let server: Server;

	const signUp = (email: string) => signUpAs(server, email);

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

	it('refuses oversized bodies on the auth routes, whether or not they say their size', async () => {
		const body = JSON.stringify({ email: 'big@example.com', password: 'x'.repeat(200 * 1024) });
		const signIn = () =>
			request(server)
				.post('/api/auth/sign-in/email')
				.set('Origin', ORIGIN)
				.set('Content-Type', 'application/json');
		const sized = await signIn().send(body);
		expect(sized.status).toBe(413);
		expect(errorOf(sized)).toMatchObject({ code: 'PAYLOAD_TOO_LARGE' });

		// A streamed body is sent without its size; supertest cannot send one.
		await once(server.listen(0), 'listening');
		const { port } = server.address() as AddressInfo;
		const stream = async (text: string) => {
			const response = await fetch(`http://127.0.0.1:${port}/api/auth/sign-in/email`, {
				method: 'POST',
				headers: { 'Content-Type': 'application/json', Origin: ORIGIN, Connection: 'close' },
				body: new Blob([text]).stream(),
				duplex: 'half',
			});
			await response.arrayBuffer();
			return response.status;
		};
		expect(await stream(body)).toBe(413);
		// A small one still reaches Better Auth, which knows no such account.
		expect(await stream('{"email":"nobody@example.com","password":"pikachu123"}')).toBe(401);
		await once(server.close(), 'close');
	});

	it('documents the error responses of every operation', () => {
		const { paths, components } = createOpenApiDocument(app);
		const operations = Object.values(paths).flatMap((item) =>
			[item.get, item.put, item.post, item.delete, item.patch].filter((op) => op !== undefined)
		);

		expect(components?.schemas?.ApiErrorDto).toBeDefined();
		expect(operations.every((operation) => operation.responses.default)).toBe(true);
		expect(paths['/api/v1/health']?.get?.responses).not.toHaveProperty('401');
		const role = paths['/api/v1/admin/users/{id}/role']?.patch?.responses;
		expect(Object.keys(role ?? {})).toEqual(['200', '400', '401', '403', '404', '409', 'default']);
		expect(JSON.stringify(role?.[409])).toContain('CANNOT_DEMOTE_SELF');
	});

	it('offers no Discord sign-in without its credentials', async () => {
		const providers = await request(server).get('/api/v1/auth/providers');

		expect(providers.status).toBe(200);
		expect(providers.body).toEqual({ discord: false });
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
		await promoteToAdmin(app, 'oak@example.com');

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
		const admin = await promoteToAdmin(app, 'elm@example.com');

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

	it('keeps a deactivated account out until an admin reactivates it', async () => {
		const adminCookie = await signUp('lance@example.com');
		const admin = await promoteToAdmin(app, 'lance@example.com');
		const userCookie = await signUp('koga@example.com');
		const { id } = (await request(server).get('/api/v1/me').set('Cookie', userCookie)).body as {
			id: string;
		};
		const post = (path: string, cookie = adminCookie) =>
			request(server).post(`/api/v1/admin/users/${path}`).set('Cookie', cookie);
		const signIn = () =>
			request(server)
				.post('/api/auth/sign-in/email')
				.set('Origin', ORIGIN)
				.send({ email: 'koga@example.com', password: 'pikachu123' });

		expect((await post(`${id}/deactivate`, userCookie)).status).toBe(403);

		const deactivated = await post(`${id}/deactivate`);
		expect(deactivated.status).toBe(200);
		expect(deactivated.body).toMatchObject({ id, banned: true });

		// Signed out of the session they had, and refused a new one.
		expect((await request(server).get('/api/v1/me').set('Cookie', userCookie)).status).toBe(401);
		const refused = await signIn();
		expect(refused.status).toBe(403);
		expect(refused.body).toMatchObject({
			code: 'BANNED_USER',
			message: 'This account has been deactivated.',
		});

		const promoted = await request(server)
			.patch(`/api/v1/admin/users/${id}/role`)
			.set('Cookie', adminCookie)
			.send({ role: 'admin' });
		expect(promoted.status).toBe(409);
		expect(errorOf(promoted).code).toBe('USER_DEACTIVATED');

		const reactivated = await post(`${id}/reactivate`);
		expect(reactivated.status).toBe(200);
		expect(reactivated.body).toMatchObject({ id, banned: false });
		expect((await signIn()).status).toBe(200);

		const adminTarget = await post(`${admin?.id}/deactivate`);
		expect(adminTarget.status).toBe(409);
		expect(errorOf(adminTarget).code).toBe('CANNOT_DEACTIVATE_ADMIN');
	});
});
