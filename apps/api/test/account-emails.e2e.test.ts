import type { Server } from 'node:http';
import type { NestExpressApplication } from '@nestjs/platform-express';
import { user, type Database } from '@focus-sash/db';
import { createEmailVerificationToken } from 'better-auth/api';
import { eq } from 'drizzle-orm';
import request from 'supertest';
import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import { DATABASE } from '../src/database/database.tokens';
import { MAX_PER_HOUR } from '../src/mail/createMailLimiter';
import { cookiesOf, postAuth, signIn, signUp, signUpUnconfirmed } from './auth';
import { createTestApp } from './createTestApp';
import { fakeMailer } from './fakeMailer';

const subjectsTo = (email: string) => fakeMailer.sentTo(email).map(({ subject }) => subject);

describe('Confirming an address and resetting a password (integration)', () => {
	let app: NestExpressApplication;
	let server: Server;

	const open = (link: string) => request(server).get(link);
	const meAs = (cookie: string) => request(server).get('/api/v1/me').set('Cookie', cookie);

	/** Opens the link of the last reset e-mail; returns the token it hands to the page. */
	const openResetLink = async (email: string) => {
		const response = await open(fakeMailer.lastLinkTo(email));
		const page = new URL(response.headers.location ?? '');
		expect(page.pathname).toBe('/reset-password');
		return page.searchParams.get('token') ?? '';
	};

	beforeAll(async () => {
		app = await createTestApp();
		server = app.getHttpServer();
	});

	afterAll(async () => {
		await app.close();
	});

	describe('confirming an address', () => {
		it('gives no session until the link in the e-mail is opened', async () => {
			const signedUp = await signUpUnconfirmed(server, 'ash@example.com');
			expect(cookiesOf(signedUp)).not.toContain('session_token');

			const refused = await signIn(server, 'ash@example.com');
			expect(refused.status).toBe(403);
			expect(refused.body).toMatchObject({ code: 'EMAIL_NOT_VERIFIED' });
			expect(cookiesOf(refused)).not.toContain('session_token');

			const confirmed = await open(fakeMailer.lastLinkTo('ash@example.com'));
			expect(confirmed.headers.location).toBe('/confirm-email');
			expect(cookiesOf(confirmed)).not.toContain('session_token');

			const signedIn = await signIn(server, 'ash@example.com');
			expect((await meAs(cookiesOf(signedIn))).status).toBe(200);
		});

		it('says an address is unconfirmed only to who knows the password', async () => {
			await signUpUnconfirmed(server, 'gary@example.com');

			const response = await signIn(server, 'gary@example.com', 'not-the-password');

			expect(response.body).toMatchObject({ code: 'INVALID_EMAIL_OR_PASSWORD' });
		});

		it('comes back with the reason when the link is invalid or expired', async () => {
			const expired = await createEmailVerificationToken(
				process.env.BETTER_AUTH_SECRET ?? '',
				'ash@example.com',
				undefined,
				-60
			);
			const confirm = (token: string) =>
				open(`/api/auth/verify-email?token=${token}&callbackURL=%2Fconfirm-email`);

			expect((await confirm(expired)).headers.location).toBe('/confirm-email?error=TOKEN_EXPIRED');
			expect((await confirm('made-up')).headers.location).toBe(
				'/confirm-email?error=INVALID_TOKEN'
			);
		});

		it('sends a new link on request, and only a few an hour', async () => {
			await signUpUnconfirmed(server, 'brock@example.com');
			const resend = () =>
				postAuth(server, 'send-verification-email', { email: 'brock@example.com' });

			const answers = [await resend(), await resend(), await resend(), await resend()];

			expect(answers.map(({ status }) => status)).toEqual([200, 200, 200, 200]);
			expect(fakeMailer.sentTo('brock@example.com')).toHaveLength(MAX_PER_HOUR);
			const confirmed = await open(fakeMailer.lastLinkTo('brock@example.com'));
			expect(confirmed.headers.location).toBe('/confirm-email');
		});

		it('keeps what a visitor typed out of the e-mail', async () => {
			await postAuth(server, 'sign-up/email', {
				email: 'victim@example.com',
				password: 'pikachu123',
				name: 'Win a prize at spam.example',
			});

			const [mail] = fakeMailer.sentTo('victim@example.com');

			expect(mail).toBeDefined();
			expect(JSON.stringify(mail)).not.toContain('spam.example');
		});
	});

	describe('signing up with an address that has an account', () => {
		it('answers as for a new one, changes nothing and tells the owner', async () => {
			await signUp(server, 'misty@example.com');

			const again = await signUpUnconfirmed(server, 'misty@example.com', 'another-password');

			expect(again.body).toMatchObject({ token: null, user: { email: 'misty@example.com' } });
			expect(subjectsTo('misty@example.com').at(-1)).toBe('You already have an account');
			expect((await signIn(server, 'misty@example.com')).status).toBe(200);
			expect((await signIn(server, 'misty@example.com', 'another-password')).status).toBe(401);
		});

		it('sends another confirmation link when the account is not confirmed yet', async () => {
			await signUpUnconfirmed(server, 'tracey@example.com');
			await signUpUnconfirmed(server, 'tracey@example.com', 'another-password');

			expect(fakeMailer.sentTo('tracey@example.com')).toHaveLength(2);
			const confirmed = await open(fakeMailer.lastLinkTo('tracey@example.com'));
			expect(confirmed.headers.location).toBe('/confirm-email');
			expect((await signIn(server, 'tracey@example.com')).status).toBe(200);
		});
	});

	describe('resetting a password', () => {
		it('sets the new password once and signs out everywhere', async () => {
			const oldCookie = await signUp(server, 'oak@example.com');
			await postAuth(server, 'request-password-reset', { email: 'oak@example.com' });
			const token = await openResetLink('oak@example.com');

			const reset = await postAuth(server, 'reset-password', { token, newPassword: 'bulbasaur1' });
			const reused = await postAuth(server, 'reset-password', { token, newPassword: 'squirtle1' });

			expect(reset.status).toBe(200);
			expect(reused.status).toBe(400);
			expect(reused.body).toMatchObject({ code: 'INVALID_TOKEN' });
			expect((await meAs(oldCookie)).status).toBe(401);
			expect((await signIn(server, 'oak@example.com')).status).toBe(401);
			expect((await signIn(server, 'oak@example.com', 'bulbasaur1')).status).toBe(200);
		});

		it('answers the same for an address without an account, and sends nothing', async () => {
			await signUp(server, 'elm@example.com');

			const known = await postAuth(server, 'request-password-reset', { email: 'elm@example.com' });
			const unknown = await postAuth(server, 'request-password-reset', {
				email: 'nobody@example.com',
			});

			expect(known.status).toBe(200);
			expect(unknown.status).toBe(200);
			expect(unknown.body).toEqual(known.body);
			expect(fakeMailer.sentTo('nobody@example.com')).toHaveLength(0);
		});

		it('confirms the address too, since the link came from its inbox', async () => {
			await signUpUnconfirmed(server, 'birch@example.com', 'a-stranger-knows-it');
			await postAuth(server, 'request-password-reset', { email: 'birch@example.com' });
			const token = await openResetLink('birch@example.com');

			await postAuth(server, 'reset-password', { token, newPassword: 'treecko-123' });

			expect((await signIn(server, 'birch@example.com', 'treecko-123')).status).toBe(200);
			expect((await signIn(server, 'birch@example.com', 'a-stranger-knows-it')).status).toBe(401);
			const [birch] = await app
				.get<Database>(DATABASE)
				.select()
				.from(user)
				.where(eq(user.email, 'birch@example.com'));
			expect(birch?.emailVerified).toBe(true);
		});

		it('comes back with the reason when the link is invalid', async () => {
			const response = await open('/api/auth/reset-password/made-up?callbackURL=%2Freset-password');

			expect(response.headers.location).toMatch(/\/reset-password\?error=INVALID_TOKEN$/);
		});
	});
});
