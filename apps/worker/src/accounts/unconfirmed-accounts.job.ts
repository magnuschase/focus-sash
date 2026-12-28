import { Inject, Injectable } from '@nestjs/common';
import { Cron } from '@nestjs/schedule';
import { UNCONFIRMED_ACCOUNT_DAYS } from '@focus-sash/contracts';
import { InjectPinoLogger, PinoLogger } from 'nestjs-pino';
import type { IClock } from '../clock/Clock.interface';
import { CLOCK } from '../clock/clock.provider';
import { AccountsRepository } from './accounts.repository';

const DAY_MS = 24 * 60 * 60 * 1000;

/** Deletes accounts nobody confirmed the e-mail address of, so made-up sign-ups do not pile up. */
@Injectable()
export class UnconfirmedAccountsJob {
	constructor(
		private readonly accountsRepository: AccountsRepository,
		@Inject(CLOCK) private readonly clock: IClock,
		@InjectPinoLogger('UnconfirmedAccountsJob') private readonly logger: PinoLogger
	) {}

	/** Every day at 03:30 UTC; a failure waits for the next day. */
	@Cron('30 3 * * *', { timeZone: 'UTC' })
	async deleteDaily() {
		try {
			const before = new Date(this.clock.now().getTime() - UNCONFIRMED_ACCOUNT_DAYS * DAY_MS);
			const deleted = await this.accountsRepository.deleteUnconfirmed(before);
			if (deleted > 0) {
				this.logger.info({ deleted }, 'Deleted unconfirmed accounts');
			}
		} catch (error) {
			this.logger.warn({ err: error }, 'Could not delete unconfirmed accounts');
		}
	}
}
