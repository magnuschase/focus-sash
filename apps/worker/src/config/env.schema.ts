import { z } from 'zod';

export const WorkerEnvSchema = z.object({
	NODE_ENV: z.enum(['development', 'test', 'production']).default('development'),
	DATABASE_URL: z.url(),
	RABBITMQ_URL: z.string().startsWith('amqp'),
	LOG_LEVEL: z.enum(['fatal', 'error', 'warn', 'info', 'debug', 'trace', 'silent']).default('info'),
});

export type WorkerEnv = z.infer<typeof WorkerEnvSchema>;

export const validateWorkerEnv = (raw: Record<string, unknown>): WorkerEnv =>
	WorkerEnvSchema.parse(
		Object.fromEntries(Object.entries(raw).filter(([, value]) => value !== ''))
	);
