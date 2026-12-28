import { describe, expect, it } from 'vitest';
import { validateEnv } from './env.schema';

const REQUIRED = {
	DATABASE_URL: 'postgres://focus:focus@localhost:5440/focus_sash',
	RABBITMQ_URL: 'amqp://localhost',
	BETTER_AUTH_SECRET: 'x'.repeat(32),
};

describe('validateEnv: mail settings', () => {
	it('sends to the local mail catcher in development', () => {
		expect(validateEnv({ ...REQUIRED, SMTP_HOST: '' })).toMatchObject({
			SMTP_HOST: 'localhost',
			SMTP_PORT: 1025,
		});
	});

	it('refuses to start in production without them, naming what is missing', () => {
		const start = () => validateEnv({ ...REQUIRED, NODE_ENV: 'production' });

		expect(start).toThrow(/SMTP_HOST/);
		expect(start).toThrow(/MAIL_FROM/);
	});

	it('uses the submission port unless another is set', () => {
		const production = {
			...REQUIRED,
			NODE_ENV: 'production',
			SMTP_HOST: 'smtp.example.com',
			MAIL_FROM: 'no-reply@example.com',
		};

		expect(validateEnv(production).SMTP_PORT).toBe(587);
		expect(validateEnv({ ...production, SMTP_PORT: '465' }).SMTP_PORT).toBe(465);
	});

	it('refuses a user without a password', () => {
		expect(() => validateEnv({ ...REQUIRED, SMTP_USER: 'no-reply@example.com' })).toThrow(
			/SMTP_PASSWORD/
		);
	});
});
