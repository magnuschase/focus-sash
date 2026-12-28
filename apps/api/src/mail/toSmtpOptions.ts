import type { Env } from '../config/env.schema';

type SmtpEnv = Pick<Env, 'SMTP_HOST' | 'SMTP_PORT' | 'SMTP_USER' | 'SMTP_PASSWORD'>;

const IMPLICIT_TLS_PORT = 465;

/** A server that needs a password only ever gets it over TLS; the local mail catcher has neither. */
export const toSmtpOptions = (env: SmtpEnv) => {
	const secure = env.SMTP_PORT === IMPLICIT_TLS_PORT;
	const server = { host: env.SMTP_HOST, port: env.SMTP_PORT, secure };
	return env.SMTP_USER && env.SMTP_PASSWORD
		? {
				...server,
				requireTLS: !secure,
				auth: { user: env.SMTP_USER, pass: env.SMTP_PASSWORD },
			}
		: server;
};
