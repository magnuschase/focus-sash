import { Global, Module } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { APP_GUARD } from '@nestjs/core';
import type { Database } from '@focus-sash/db';
import type { Env } from '../config/env.schema';
import { DATABASE } from '../database/database.tokens';
import { AccountMails } from './account-mails.service';
import { AuthGuard } from './Auth.guard';
import { AuthProvidersController } from './auth-providers.controller';
import { createAuth } from './auth.factory';
import { AUTH } from './auth.tokens';
import { RolesGuard } from './Roles.guard';

@Global()
@Module({
	controllers: [AuthProvidersController],
	providers: [
		AccountMails,
		{
			provide: AUTH,
			inject: [DATABASE, ConfigService, AccountMails],
			useFactory: (db: Database, config: ConfigService<Env, true>, mails: AccountMails) =>
				createAuth(
					db,
					{
						WEB_ORIGIN: config.get('WEB_ORIGIN', { infer: true }),
						BETTER_AUTH_URL: config.get('BETTER_AUTH_URL', { infer: true }),
						BETTER_AUTH_SECRET: config.get('BETTER_AUTH_SECRET', { infer: true }),
						CLIENT_IP_HEADER: config.get('CLIENT_IP_HEADER', { infer: true }),
						DISCORD_CLIENT_ID: config.get('DISCORD_CLIENT_ID', { infer: true }),
						DISCORD_CLIENT_SECRET: config.get('DISCORD_CLIENT_SECRET', { infer: true }),
					},
					mails
				),
		},
		// Order matters: authenticate first, then check roles.
		{ provide: APP_GUARD, useClass: AuthGuard },
		{ provide: APP_GUARD, useClass: RolesGuard },
	],
	exports: [AUTH],
})
export class AuthModule {}
