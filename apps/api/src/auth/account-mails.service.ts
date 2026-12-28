import { Inject, Injectable } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { UNCONFIRMED_ACCOUNT_DAYS } from '@focus-sash/contracts';
import { createEmailVerificationToken } from 'better-auth/api';
import type { IClock } from '../common/clock/Clock.interface';
import { CLOCK } from '../common/clock/clock.provider';
import type { Env } from '../config/env.schema';
import { createMailLimiter } from '../mail/createMailLimiter';
import { MAILER } from '../mail/mail.tokens';
import type { IMailer } from '../mail/Mailer.interface';
import { toMailMessage } from '../mail/toMailMessage';

const HOUR = 60 * 60;
export const CONFIRMATION_LIFETIME_SECONDS = 24 * HOUR;
export const RESET_LIFETIME_SECONDS = HOUR;

const MAIL_KIND = {
	Confirmation: 'confirmation',
	PasswordReset: 'password-reset',
	AccountExists: 'account-exists',
} as const;

const FIRST_PASSWORD_COUNTS =
	'You signed up with this address before, and the account kept its first password. If you do not know it, choose "Forgot password?" when signing in.';

/**
 * The e-mails about an account. Anyone can have one sent to any address, so they hold nothing the
 * sender typed (a name could be an advert), and an address only gets a few (createMailLimiter):
 * past that nothing is sent, and the request answers as always.
 */
@Injectable()
export class AccountMails {
	private readonly limiter = createMailLimiter();

	constructor(
		@Inject(MAILER) private readonly mailer: IMailer,
		@Inject(CLOCK) private readonly clock: IClock,
		@Inject(ConfigService) private readonly config: ConfigService<Env, true>
	) {}

	sendConfirmation(email: string, token: string, note?: string) {
		if (this.limiter.take(MAIL_KIND.Confirmation, email, this.clock.now())) {
			this.mailer.send(
				toMailMessage({
					to: email,
					subject: 'Confirm your e-mail address',
					intro: ['Someone, hopefully you, created a Focus Sash account with this address.'],
					link: {
						label: 'Confirm e-mail address',
						url: this.authUrl('verify-email', { token, callbackURL: '/confirm-email' }),
					},
					outro: [
						...(note ? [note] : []),
						`The link works for 24 hours. If this was not you, ignore this e-mail: the account cannot be used, and it is deleted after ${UNCONFIRMED_ACCOUNT_DAYS} days.`,
					],
				})
			);
		}
		return Promise.resolve();
	}

	sendPasswordReset(email: string, token: string) {
		if (this.limiter.take(MAIL_KIND.PasswordReset, email, this.clock.now())) {
			this.mailer.send(
				toMailMessage({
					to: email,
					subject: 'Reset your password',
					intro: [
						'Someone, hopefully you, asked to reset the password of your Focus Sash account.',
					],
					link: {
						label: 'Choose a new password',
						url: this.authUrl(`reset-password/${token}`, { callbackURL: '/reset-password' }),
					},
					outro: [
						'The link works once, for an hour. If this was not you, ignore this e-mail: your password stays as it is.',
					],
				})
			);
		}
		return Promise.resolve();
	}

	/** A sign-up with an address that has an account changes nothing; only the inbox hears of it. */
	async sendSignedUpAgain({ email, emailVerified }: { email: string; emailVerified: boolean }) {
		if (!emailVerified) {
			const token = await createEmailVerificationToken(
				this.config.get('BETTER_AUTH_SECRET', { infer: true }),
				email,
				undefined,
				CONFIRMATION_LIFETIME_SECONDS
			);
			await this.sendConfirmation(email, token, FIRST_PASSWORD_COUNTS);
			return;
		}
		if (this.limiter.take(MAIL_KIND.AccountExists, email, this.clock.now())) {
			this.mailer.send(
				toMailMessage({
					to: email,
					subject: 'You already have an account',
					intro: [
						'Someone, hopefully you, tried to create a Focus Sash account with this address, which already has one.',
					],
					link: { label: 'Sign in', url: this.webUrl('/login') },
					outro: [
						'If you do not know your password, choose "Forgot password?" there. If this was not you, ignore this e-mail: nothing has changed.',
					],
				})
			);
		}
	}

	private webUrl(path: string) {
		return new URL(path, this.config.get('WEB_ORIGIN', { infer: true })).href;
	}

	/** A Better Auth link, which checks its token and then goes on to a page of the web app. */
	private authUrl(path: string, query: Record<string, string>) {
		const url = new URL(`/api/auth/${path}`, this.config.get('BETTER_AUTH_URL', { infer: true }));
		url.search = new URLSearchParams(query).toString();
		return url.href;
	}
}
