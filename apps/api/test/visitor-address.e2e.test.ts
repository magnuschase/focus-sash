import type { NestExpressApplication } from '@nestjs/platform-express';
import { session, type Database } from '@focus-sash/db';
import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import { AccountMails } from '../src/auth/account-mails.service';
import { createAuth } from '../src/auth/auth.factory';
import { DATABASE } from '../src/database/database.tokens';
import { ORIGIN, signUp } from './auth';
import { createTestApp } from './createTestApp';

describe("The visitor's address (integration)", () => {
	let app: NestExpressApplication;
	let db: Database;

	/** Signs in with the headers a request arrives with; returns the address Better Auth took from them. */
	const addressOf = async (headers: Record<string, string>) => {
		const auth = createAuth(
			db,
			{
				WEB_ORIGIN: ORIGIN,
				BETTER_AUTH_URL: ORIGIN,
				BETTER_AUTH_SECRET: 'x'.repeat(32),
				CLIENT_IP_HEADER: 'cf-connecting-ip',
				DISCORD_CLIENT_ID: undefined,
				DISCORD_CLIENT_SECRET: undefined,
			},
			app.get(AccountMails)
		);
		await db.delete(session);
		const response = await auth.handler(
			new Request(`${ORIGIN}/api/auth/sign-in/email`, {
				method: 'POST',
				headers: { 'Content-Type': 'application/json', Origin: ORIGIN, ...headers },
				body: JSON.stringify({ email: 'red@example.com', password: 'pikachu123' }),
			})
		);
		expect(response.status).toBe(200);
		const [stored] = await db.select({ address: session.ipAddress }).from(session);
		return stored?.address;
	};

	beforeAll(async () => {
		app = await createTestApp();
		db = app.get<Database>(DATABASE);
		await signUp(app.getHttpServer(), 'red@example.com');
	});

	afterAll(async () => {
		await app?.close();
	});

	it('is what the proxy in front says, not what the visitor claims', async () => {
		const real = '203.0.113.7';
		expect(await addressOf({ 'CF-Connecting-IP': real })).toBe(real);
		expect(await addressOf({ 'CF-Connecting-IP': real, 'X-Forwarded-For': '198.51.100.1' })).toBe(
			real
		);
		// Only the header that was chosen counts.
		expect(await addressOf({ 'X-Forwarded-For': '198.51.100.1' })).not.toBe('198.51.100.1');
	});
});
