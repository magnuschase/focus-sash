import path from 'node:path';
import { Module } from '@nestjs/common';
import { ConfigModule, ConfigService } from '@nestjs/config';
import { APP_FILTER, APP_PIPE } from '@nestjs/core';
import { LoggerModule } from 'nestjs-pino';
import { AuthModule } from './auth/auth.module';
import { ClockModule } from './common/clock/clock.module';
import { AllExceptionsFilter } from './common/filters/AllExceptions.filter';
import type { IAppRequest } from './common/AppRequest.interface';
import { ZodValidationPipe } from './common/pipes/ZodValidation.pipe';
import { validateEnv, type Env } from './config/env.schema';
import { DatabaseModule } from './database/database.module';
import { MailModule } from './mail/mail.module';
import { MessagingModule } from './messaging/messaging.module';
import { AdminModule } from './modules/admin/admin.module';
import { AliasesModule } from './modules/aliases/aliases.module';
import { AnalyticsModule } from './modules/analytics/analytics.module';
import { ArchetypesModule } from './modules/archetypes/archetypes.module';
import { DexModule } from './modules/dex/dex.module';
import { ImportsModule } from './modules/imports/imports.module';
import { HealthModule } from './modules/health/health.module';
import { MatchesModule } from './modules/matches/matches.module';
import { MeModule } from './modules/me/me.module';
import { PasrsModule } from './modules/pasrs/pasrs.module';
import { PlannerModule } from './modules/planner/planner.module';
import { TeamsModule } from './modules/teams/teams.module';
import { TournamentsModule } from './modules/tournaments/tournaments.module';
import { TeamFilesModule } from './modules/team-files/team-files.module';
import { VsRecorderModule } from './modules/vs-recorder/vs-recorder.module';

@Module({
	imports: [
		ConfigModule.forRoot({
			isGlobal: true,
			cache: true,
			// apps/api/.env first, then the monorepo root .env; real environment variables always win.
			envFilePath: [path.resolve(process.cwd(), '.env'), path.resolve(process.cwd(), '../../.env')],
			validate: validateEnv,
		}),
		LoggerModule.forRootAsync({
			inject: [ConfigService],
			useFactory: (config: ConfigService<Env, true>) => ({
				pinoHttp: {
					level: config.get('LOG_LEVEL', { infer: true }),
					// The id is assigned by requestIdMiddleware, which runs before Nest.
					genReqId: (req) => (req as IAppRequest).id,
					// The container's health check asks every few seconds: logging it would push everything
					// else out of the size-limited logs within days.
					autoLogging: { ignore: (req) => req.url === '/api/v1/health' },
					redact: ['req.headers.cookie', 'req.headers.authorization', 'res.headers["set-cookie"]'],
					transport:
						config.get('NODE_ENV', { infer: true }) === 'development'
							? { target: 'pino-pretty', options: { singleLine: true } }
							: undefined,
				},
			}),
		}),
		ClockModule,
		DatabaseModule,
		MessagingModule,
		MailModule,
		AuthModule,
		HealthModule,
		MeModule,
		AdminModule,
		DexModule,
		TeamsModule,
		AliasesModule,
		ImportsModule,
		PasrsModule,
		AnalyticsModule,
		ArchetypesModule,
		MatchesModule,
		PlannerModule,
		TournamentsModule,
		VsRecorderModule,
		TeamFilesModule,
	],
	providers: [
		{ provide: APP_FILTER, useClass: AllExceptionsFilter },
		{ provide: APP_PIPE, useClass: ZodValidationPipe },
	],
})
export class AppModule {}
