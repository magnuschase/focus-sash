import type { IMailer } from '../src/mail/Mailer.interface';
import type { IMailMessage } from '../src/mail/MailMessage.interface';

const sent: IMailMessage[] = [];

const sentTo = (email: string) => sent.filter((message) => message.to === email);

/** Keeps the app's e-mails in memory instead of sending them. */
export const fakeMailer = {
	send: (message: IMailMessage) => {
		sent.push(message);
	},
	sentTo,
	/** Path and query of the link in the last e-mail to that address. */
	lastLinkTo: (email: string) => {
		const link = /https?:\/\/\S+/.exec(sentTo(email).at(-1)?.text ?? '');
		if (!link) {
			throw new Error(`No link was sent to ${email}`);
		}
		const { pathname, search } = new URL(link[0]);
		return `${pathname}${search}`;
	},
} satisfies IMailer & Record<string, unknown>;
