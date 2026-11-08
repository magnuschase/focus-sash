import type { Server } from 'node:http';
import type { NestExpressApplication } from '@nestjs/platform-express';
import { user, type Database } from '@focus-sash/db';
import { eq, sql } from 'drizzle-orm';
import request from 'supertest';
import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import { DATABASE } from '../src/database/database.tokens';
import { ORIGIN, promoteToAdmin, signUp } from './auth';
import { createTestApp } from './createTestApp';

describe('Deleting your own account (integration)', () => {
	let app: NestExpressApplication;
	let server: Server;

	const deleteAccount = (cookie: string, password: string) =>
		request(server)
			.post('/api/auth/delete-user')
			.set('Origin', ORIGIN)
			.set('Cookie', cookie)
			.send({ password });

	const accountsOf = (email: string) =>
		app.get<Database>(DATABASE).select().from(user).where(eq(user.email, email));

	beforeAll(async () => {
		app = await createTestApp();
		server = app.getHttpServer();
	});

	afterAll(async () => {
		await app.close();
	});

	it('keeps the account when the password is wrong', async () => {
		const cookie = await signUp(server, 'wrong-password@example.test');

		const response = await deleteAccount(cookie, 'not-the-password');

		expect(response.status).toBe(400);
		expect(response.body).toMatchObject({ code: 'INVALID_PASSWORD' });
		expect(await accountsOf('wrong-password@example.test')).toHaveLength(1);
	});

	it('removes the account, its data and its session', async () => {
		const cookie = await signUp(server, 'leaving@example.test');
		const alias = await request(server)
			.post('/api/v1/me/aliases')
			.set('Cookie', cookie)
			.send({ platform: 'SHOWDOWN', handle: 'LeavingTrainer' });
		expect(alias.status).toBe(201);

		const response = await deleteAccount(cookie, 'pikachu123');

		expect(response.status).toBe(200);
		expect(await accountsOf('leaving@example.test')).toHaveLength(0);
		const { rows } = await app
			.get<Database>(DATABASE)
			.execute(
				sql`select count(*)::int as count from player_aliases where handle = 'LeavingTrainer'`
			);
		expect(rows).toEqual([{ count: 0 }]);
		expect((await request(server).get('/api/v1/me').set('Cookie', cookie)).status).toBe(401);
	});

	it('refuses an admin', async () => {
		const cookie = await signUp(server, 'admin-leaving@example.test');
		await promoteToAdmin(app, 'admin-leaving@example.test');

		const response = await deleteAccount(cookie, 'pikachu123');

		expect(response.status).toBe(409);
		expect(response.body).toMatchObject({ code: 'CANNOT_DELETE_ADMIN' });
		expect(await accountsOf('admin-leaving@example.test')).toHaveLength(1);
	});
});
