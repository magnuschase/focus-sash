import type { Server } from 'node:http';
import type { NestExpressApplication } from '@nestjs/platform-express';
import { user, type Database } from '@focus-sash/db';
import { eq } from 'drizzle-orm';
import request from 'supertest';
import { afterAll, afterEach, beforeAll, describe, expect, it, vi } from 'vitest';
import { DATABASE } from '../src/database/database.tokens';
import { cookiesOf, ORIGIN, signUp, signUpUnconfirmed } from './auth';
import { createTestApp } from './createTestApp';

// app.module reads the environment as soon as it is loaded.
vi.hoisted(() => {
	process.env.DISCORD_CLIENT_ID = 'test-client-id';
	process.env.DISCORD_CLIENT_SECRET = 'test-client-secret';
});

const realFetch = globalThis.fetch;

/** Discord's token and profile endpoints, for a user with that e-mail; the rest goes through. */
const stubDiscord = (email: string, verified: boolean) =>
	vi.stubGlobal('fetch', (input: Parameters<typeof fetch>[0], init?: RequestInit) => {
		const url = input instanceof Request ? input.url : String(input);
		if (url === 'https://discord.com/api/oauth2/token') {
			return Promise.resolve(
				Response.json({ access_token: 'token', token_type: 'Bearer', expires_in: 3600 })
			);
		}
		if (decodeURIComponent(url) === 'https://discord.com/api/users/@me') {
			return Promise.resolve(
				Response.json({
					id: `${email.length}0000000000000000`,
					username: email.split('@')[0],
					global_name: null,
					avatar: null,
					discriminator: '0',
					email,
					verified,
				})
			);
		}
		return realFetch(input, init);
	});

describe('Sign-in with Discord (integration)', () => {
	let app: NestExpressApplication;
	let server: Server;

	/** Starts a sign-in and comes back from Discord with `query` (by default, allowed). */
	const signInWithDiscord = async (
		email: string,
		query: Record<string, string> = { code: 'c' },
		verified = true
	) => {
		stubDiscord(email, verified);
		const started = await request(server)
			.post('/api/auth/sign-in/social')
			.set('Origin', ORIGIN)
			.send({
				provider: 'discord',
				callbackURL: '/teams',
				errorCallbackURL: '/login?next=%2Fteams',
			});
		expect(started.status).toBe(200);
		const state = new URL((started.body as { url: string }).url).searchParams.get('state');
		return request(server)
			.get('/api/auth/callback/discord')
			.query({ ...query, state })
			.set('Cookie', cookiesOf(started));
	};

	const errorOfRedirect = (response: request.Response) =>
		new URL(response.headers.location ?? '', ORIGIN).searchParams.get('error');

	beforeAll(async () => {
		app = await createTestApp();
		server = app.getHttpServer();
	});

	afterEach(() => {
		vi.unstubAllGlobals();
	});

	afterAll(async () => {
		await app?.close();
	});

	it('says Discord is available', async () => {
		const providers = await request(server).get('/api/v1/auth/providers');

		expect(providers.body).toEqual({ discord: true });
	});

	it('creates the account of a new user and lands where they were going', async () => {
		const response = await signInWithDiscord('red@example.com');

		expect(response.status).toBe(302);
		expect(response.headers.location).toBe('/teams');
		const me = await request(server).get('/api/v1/me').set('Cookie', cookiesOf(response));
		expect(me.status).toBe(200);
		expect(me.body).toMatchObject({ email: 'red@example.com', name: 'red', role: 'user' });
	});

	it('keeps a deactivated account out', async () => {
		await signInWithDiscord('blue@example.com');
		await app
			.get<Database>(DATABASE)
			.update(user)
			.set({ banned: true })
			.where(eq(user.email, 'blue@example.com'));

		const response = await signInWithDiscord('blue@example.com');

		expect(response.status).toBe(302);
		expect(response.headers.location).toMatch(/^\/login\?next=%2Fteams&error=BANNED_USER/);
	});

	it('does not take over an account with a password, confirmed or not', async () => {
		await signUp(server, 'green@example.com');
		await signUpUnconfirmed(server, 'sapphire@example.com');

		const confirmed = await signInWithDiscord('green@example.com');
		const unconfirmed = await signInWithDiscord('sapphire@example.com');

		expect(errorOfRedirect(confirmed)).toBe('account_not_linked');
		expect(cookiesOf(confirmed)).not.toContain('session_token');
		expect(errorOfRedirect(unconfirmed)).toBe('account_not_linked');
		expect(cookiesOf(unconfirmed)).not.toContain('session_token');
	});

	it('creates no account for an address Discord has not verified', async () => {
		const response = await signInWithDiscord('silver@example.com', { code: 'c' }, false);

		expect(errorOfRedirect(response)).toBe('email_not_verified');
		expect(cookiesOf(response)).not.toContain('session_token');
		const users = await app
			.get<Database>(DATABASE)
			.select()
			.from(user)
			.where(eq(user.email, 'silver@example.com'));
		expect(users).toHaveLength(0);
	});

	it('comes back with the reason when the user cancels at Discord', async () => {
		const response = await signInWithDiscord('gold@example.com', { error: 'access_denied' });

		expect(errorOfRedirect(response)).toBe('access_denied');
	});
});
