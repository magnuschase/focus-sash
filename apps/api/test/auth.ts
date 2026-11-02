import type { Server } from 'node:http';
import type { NestExpressApplication } from '@nestjs/platform-express';
import { user, type Database } from '@focus-sash/db';
import { eq } from 'drizzle-orm';
import request from 'supertest';
import { expect } from 'vitest';
import { DATABASE } from '../src/database/database.tokens';

export const ORIGIN = 'http://localhost:3000';

/** Signs up through Better Auth and returns the session cookie header. */
export const signUp = async (server: Server, email: string) => {
	const response = await request(server)
		.post('/api/auth/sign-up/email')
		.set('Origin', ORIGIN)
		.send({ email, password: 'pikachu123', name: email.split('@')[0] });
	expect(response.status).toBe(200);
	const cookies = response.get('Set-Cookie') ?? [];
	return cookies.map((cookie) => cookie.split(';')[0]).join('; ');
};

export const promoteToAdmin = async (app: NestExpressApplication, email: string) => {
	const [promoted] = await app
		.get<Database>(DATABASE)
		.update(user)
		.set({ role: 'admin' })
		.where(eq(user.email, email))
		.returning();
	return promoted;
};
