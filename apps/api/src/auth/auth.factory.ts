import { authSchema, type Database } from '@focus-sash/db';
import { USER_ROLE } from '@focus-sash/contracts';
import { betterAuth } from 'better-auth';
import { drizzleAdapter } from 'better-auth/adapters/drizzle';
import { admin, openAPI } from 'better-auth/plugins';
import type { Env } from '../config/env.schema';

export type AuthEnv = Pick<
	Env,
	| 'WEB_ORIGIN'
	| 'BETTER_AUTH_URL'
	| 'BETTER_AUTH_SECRET'
	| 'DISCORD_CLIENT_ID'
	| 'DISCORD_CLIENT_SECRET'
>;

const discordProvider = (env: AuthEnv) =>
	env.DISCORD_CLIENT_ID && env.DISCORD_CLIENT_SECRET
		? { discord: { clientId: env.DISCORD_CLIENT_ID, clientSecret: env.DISCORD_CLIENT_SECRET } }
		: {};

/**
 * Better Auth runs inside the API (mounted at /api/auth/*) and stores users, sessions and accounts in our
 * Postgres. The browser talks to it through the Next.js rewrite, so session cookies are same-origin.
 */
export const createAuth = (db: Database, env: AuthEnv) =>
	betterAuth({
		appName: 'Focus Sash',
		baseURL: env.BETTER_AUTH_URL,
		basePath: '/api/auth',
		secret: env.BETTER_AUTH_SECRET,
		trustedOrigins: [env.WEB_ORIGIN],
		database: drizzleAdapter(db, { provider: 'pg', schema: authSchema }),
		emailAndPassword: {
			enabled: true,
			minPasswordLength: 8,
		},
		socialProviders: discordProvider(env),
		plugins: [
			admin({
				defaultRole: USER_ROLE.User,
				adminRoles: [USER_ROLE.Admin],
				bannedUserMessage: 'This account has been deactivated.',
			}),
			// Exposes /api/auth/open-api/generate-schema, rendered next to our API in Scalar.
			openAPI(),
		],
	});

export type Auth = ReturnType<typeof createAuth>;
