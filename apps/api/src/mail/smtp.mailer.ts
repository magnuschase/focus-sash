import { Inject, Injectable } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { InjectPinoLogger, PinoLogger } from 'nestjs-pino';
import { createTransport } from 'nodemailer';
import type { Env } from '../config/env.schema';
import type { IMailer } from './Mailer.interface';
import type { IMailMessage } from './MailMessage.interface';
import { toSmtpOptions } from './toSmtpOptions';

@Injectable()
export class SmtpMailer implements IMailer {
	private readonly from: string;

	private readonly transport: ReturnType<typeof createTransport>;

	constructor(
		@Inject(ConfigService) config: ConfigService<Env, true>,
		@InjectPinoLogger('SmtpMailer') private readonly logger: PinoLogger
	) {
		this.from = config.get('MAIL_FROM', { infer: true });
		this.transport = createTransport(
			toSmtpOptions({
				SMTP_HOST: config.get('SMTP_HOST', { infer: true }),
				SMTP_PORT: config.get('SMTP_PORT', { infer: true }),
				SMTP_USER: config.get('SMTP_USER', { infer: true }),
				SMTP_PASSWORD: config.get('SMTP_PASSWORD', { infer: true }),
			})
		);
	}

	send(message: IMailMessage) {
		this.transport
			.sendMail({ ...message, from: this.from })
			.catch((error: unknown) =>
				this.logger.error({ err: error, subject: message.subject }, 'Could not send an e-mail')
			);
	}
}
