import { describe, expect, it } from 'vitest';
import { toSmtpOptions } from './toSmtpOptions';

const server = { SMTP_HOST: 'smtp.example.com' };
const login = { SMTP_USER: 'no-reply@example.com', SMTP_PASSWORD: 'secret' };

describe('toSmtpOptions', () => {
	it('never sends a password without TLS', () => {
		expect(toSmtpOptions({ ...server, ...login, SMTP_PORT: 587 })).toMatchObject({
			secure: false,
			requireTLS: true,
		});
		expect(toSmtpOptions({ ...server, ...login, SMTP_PORT: 465 })).toMatchObject({ secure: true });
	});

	it('needs neither a password nor TLS for the local mail catcher', () => {
		const options = toSmtpOptions({
			...server,
			SMTP_PORT: 1025,
			SMTP_USER: undefined,
			SMTP_PASSWORD: undefined,
		});

		expect(options).toEqual({ host: 'smtp.example.com', port: 1025, secure: false });
	});
});
