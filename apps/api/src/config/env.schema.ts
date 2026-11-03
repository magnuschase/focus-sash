import { z } from 'zod';

const booleanFromString = (defaultValue: 'true' | 'false') =>
	z
		.enum(['true', 'false'])
		.default(defaultValue)
		.transform((value) => value === 'true');

export const EnvSchema = z.object({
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
	DISCORD_CLIENT_ID: z.string().optional(),
	DISCORD_CLIENT_SECRET: z.string().optional(),
});

export type Env = z.infer<typeof EnvSchema>;

export const validateEnv = (raw: Record<string, unknown>): Env => {
	// Empty strings in .env mean "not set".
	const cleaned = Object.fromEntries(Object.entries(raw).filter(([, value]) => value !== ''));
	return EnvSchema.parse(cleaned);
};
