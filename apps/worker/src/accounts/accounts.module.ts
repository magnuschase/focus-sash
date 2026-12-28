import { Module } from '@nestjs/common';
import { clockProvider } from '../clock/clock.provider';
import { AccountsRepository } from './accounts.repository';
import { UnconfirmedAccountsJob } from './unconfirmed-accounts.job';

@Module({
	providers: [UnconfirmedAccountsJob, AccountsRepository, clockProvider],
})
export class AccountsModule {}
