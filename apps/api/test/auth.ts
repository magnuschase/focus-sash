import type { Server } from 'node:http';
import type { NestExpressApplication } from '@nestjs/platform-express';
import { user, type Database } from '@focus-sash/db';
import { eq } from 'drizzle-orm';
import request from 'supertest';
import { expect } from 'vitest';
import { DATABASE } from '../src/database/database.tokens';
import { fakeMailer } from './fakeMailer';

export const ORIGIN = 'http://localhost:3000';

const PASSWORD = 'pikachu123';

export const cookiesOf = (response: request.Response) =>
	(response.get('Set-Cookie') ?? []).map((cookie) => cookie.split(';')[0]).join('; ');

export const postAuth = (server: Server, path: string, body: object) =>
	request(server).post(`/api/auth/${path}`).set('Origin', ORIGIN).send(body);

/** Signs up through Better Auth and leaves the address unconfirmed. */
export const signUpUnconfirmed = async (server: Server, email: string, password = PASSWORD) => {
	const response = await postAuth(server, 'sign-up/email', {
		email,
		password,
		name: email.split('@')[0],
	});
	expect(response.status).toBe(200);
	return response;
};

export const signIn = (server: Server, email: string, password = PASSWORD) =>
	postAuth(server, 'sign-in/email', { email, password });

/** Signs up, opens the link in the confirmation e-mail, signs in and returns the cookie header. */
export const signUp = async (server: Server, email: string) => {
	await signUpUnconfirmed(server, email);
	const confirmed = await request(server).get(fakeMailer.lastLinkTo(email));
	expect(confirmed.headers.location).toBe('/confirm-email');
	const signedIn = await signIn(server, email);
	expect(signedIn.status).toBe(200);
	return cookiesOf(signedIn);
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
