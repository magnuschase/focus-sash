import { authSchema, user as users, type Database } from '@focus-sash/db';
import { USER_ROLE } from '@focus-sash/contracts';
import { betterAuth, type User } from 'better-auth';
import { drizzleAdapter } from 'better-auth/adapters/drizzle';
import { APIError } from 'better-auth/api';
import { admin, openAPI } from 'better-auth/plugins';
import { eq } from 'drizzle-orm';
import type { Env } from '../config/env.schema';
import {
	CONFIRMATION_LIFETIME_SECONDS,
	RESET_LIFETIME_SECONDS,
	type AccountMails,
} from './account-mails.service';

export type AuthEnv = Pick<
	Env,
	| 'WEB_ORIGIN'
	| 'BETTER_AUTH_URL'
	| 'BETTER_AUTH_SECRET'
	| 'CLIENT_IP_HEADER'
	| 'DISCORD_CLIENT_ID'
	| 'DISCORD_CLIENT_SECRET'
>;

const discordProvider = (env: AuthEnv) =>
	env.DISCORD_CLIENT_ID && env.DISCORD_CLIENT_SECRET
		? { discord: { clientId: env.DISCORD_CLIENT_ID, clientSecret: env.DISCORD_CLIENT_SECRET } }
		: {};

const MINUTE = 60;

/**
 * Better Auth runs inside the API (mounted at /api/auth/*) and stores users, sessions and accounts in our
 * Postgres. The browser talks to it through the Next.js rewrite, so session cookies are same-origin.
 */
export const createAuth = (db: Database, env: AuthEnv, mails: AccountMails) =>
	betterAuth({
		appName: 'Focus Sash',
		baseURL: env.BETTER_AUTH_URL,
		basePath: '/api/auth',
		secret: env.BETTER_AUTH_SECRET,
		trustedOrigins: [env.WEB_ORIGIN],
		advanced: { ipAddress: { ipAddressHeaders: [env.CLIENT_IP_HEADER] } },
		database: drizzleAdapter(db, { provider: 'pg', schema: authSchema }),
		emailAndPassword: {
			enabled: true,
			minPasswordLength: 8,
			// No session before the address is confirmed. A sign-up then also answers the same whether or
			// not the address has an account; its owner gets an e-mail about it instead.
			requireEmailVerification: true,
			onExistingUserSignUp: ({ user }) => mails.sendSignedUpAgain(user),
			resetPasswordTokenExpiresIn: RESET_LIFETIME_SECONDS,
			revokeSessionsOnPasswordReset: true,
			sendResetPassword: ({ user, token }) => mails.sendPasswordReset(user.email, token),
			// The link came from their inbox, which is all a confirmation would show.
			onPasswordReset: async ({ user }) => {
				await db.update(users).set({ emailVerified: true }).where(eq(users.id, user.id));
			},
		},
		emailVerification: {
			expiresIn: CONFIRMATION_LIFETIME_SECONDS,
			sendVerificationEmail: ({ user, token }) => mails.sendConfirmation(user.email, token),
			// Opening the link does not sign in: someone could have signed up with another person's address
			// and a password of their own, and its owner would be using that account without knowing.
			autoSignInAfterVerification: false,
		},
		account: {
			// Addresses from before confirmation count as confirmed without anyone having checked them, so
			// a Discord sign-in is never joined to an account with a password.
			accountLinking: { disableImplicitLinking: true },
		},
		// Per visitor, on top of Better Auth's own limits (3 sign-ins every 10 s). On only in production.
		// Loose enough for a tournament's players on one Wi-Fi; AccountMails limits each address.
		rateLimit: {
			customRules: {
				'/sign-up/email': { window: 15 * MINUTE, max: 10 },
				'/send-verification-email': { window: 15 * MINUTE, max: 10 },
				'/request-password-reset': { window: 15 * MINUTE, max: 10 },
			},
		},
		socialProviders: discordProvider(env),
		user: {
			// Discord lets people in before they confirm their address there: without this, anyone could
			// hold an account under someone else's.
			validateUserInfo: ({ user, source }) =>
				source.action === 'create-user' && source.method === 'oauth' && !user.emailVerified
					? { error: 'email_not_verified' }
					: undefined,
			deleteUser: {
				enabled: true,
				// Like deactivating: an admin is made a user first, so the app keeps an administrator.
				beforeDelete: ({ role }: User & { role?: string }) =>
					role === USER_ROLE.Admin
						? Promise.reject(
								new APIError('CONFLICT', {
									code: 'CANNOT_DELETE_ADMIN',
									message:
										'Another admin has to make you a user before you can delete your account',
								})
							)
						: Promise.resolve(),
			},
		},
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
