import { z } from 'zod';

const booleanFromString = (defaultValue: 'true' | 'false') =>
	z
		.enum(['true', 'false'])
		.default(defaultValue)
		.transform((value) => value === 'true');

const EnvVariablesSchema = z.object({
	NODE_ENV: z.enum(['development', 'test', 'production']).default('development'),
	API_PORT: z.coerce.number().int().positive().default(4000),
	DATABASE_URL: z.url(),
	RABBITMQ_URL: z.string().startsWith('amqp'),
	DB_MIGRATE_ON_BOOT: booleanFromString('false'),
	/** Import species from Pokémon Showdown on startup when the species table is empty. */
	DEX_SYNC_ON_BOOT: booleanFromString('true'),
	WEB_ORIGIN: z.url().default('http://localhost:3000'),
	LOG_LEVEL: z.enum(['fatal', 'error', 'warn', 'info', 'debug', 'trace', 'silent']).default('info'),
	BETTER_AUTH_SECRET: z.string().min(32, 'Generate one with `openssl rand -base64 32`'),
	BETTER_AUTH_URL: z.url().default('http://localhost:3000'),
	/**
	 * The header with the visitor's address, which sign-in limits count by. It has to be one the proxy in
	 * front of the app always sets itself: visitors could send any other with an address they made up.
	 */
	CLIENT_IP_HEADER: z.string().toLowerCase().default('x-forwarded-for'),
	DISCORD_CLIENT_ID: z.string().optional(),
	DISCORD_CLIENT_SECRET: z.string().optional(),
	SMTP_HOST: z.string().optional(),
	SMTP_PORT: z.coerce.number().int().positive().optional(),
	SMTP_USER: z.string().optional(),
	SMTP_PASSWORD: z.string().optional(),
	/** The sender of every e-mail, e.g. `Focus Sash <no-reply@example.com>`. */
	MAIL_FROM: z.string().optional(),
});

/** Nobody could confirm a new account or reset a password without mail, so production needs it. */
const REQUIRED_IN_PRODUCTION = ['SMTP_HOST', 'MAIL_FROM'] as const;

const SUBMISSION_PORT = 587;
/** Where the mail catcher of docker-compose.yml (Mailpit) listens. */
const MAIL_CATCHER = { host: 'localhost', port: 1025 };

export const EnvSchema = EnvVariablesSchema.superRefine((env, context) => {
	if (env.NODE_ENV === 'production') {
		REQUIRED_IN_PRODUCTION.filter((name) => !env[name]).forEach((name) =>
			context.addIssue({
				code: 'custom',
				path: [name],
				message: 'Required in production: the API sends confirmation and password reset e-mails',
			})
		);
	}
	if (Boolean(env.SMTP_USER) !== Boolean(env.SMTP_PASSWORD)) {
		context.addIssue({
			code: 'custom',
			path: [env.SMTP_USER ? 'SMTP_PASSWORD' : 'SMTP_USER'],
			message: 'Set both SMTP_USER and SMTP_PASSWORD, or neither',
		});
	}
}).transform((env) => ({
	...env,
	SMTP_HOST: env.SMTP_HOST ?? MAIL_CATCHER.host,
	SMTP_PORT: env.SMTP_PORT ?? (env.SMTP_HOST ? SUBMISSION_PORT : MAIL_CATCHER.port),
	MAIL_FROM: env.MAIL_FROM ?? 'Focus Sash <no-reply@focus-sash.test>',
}));

export type Env = z.infer<typeof EnvSchema>;

export const validateEnv = (raw: Record<string, unknown>): Env => {
	// Empty strings in .env mean "not set".
	const cleaned = Object.fromEntries(Object.entries(raw).filter(([, value]) => value !== ''));
	return EnvSchema.parse(cleaned);
};
