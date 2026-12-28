import type { IMailMessage } from './MailMessage.interface';

export interface IMailer {
	/**
	 * Hands a message over and returns at once: how long a request takes must not tell whether it sent
	 * mail, i.e. whether an address has an account. A failure is logged.
	 */
	send(message: IMailMessage): void;
}
