import path from 'node:path';
import { Module } from '@nestjs/common';
import { ConfigModule, ConfigService } from '@nestjs/config';
import { ScheduleModule } from '@nestjs/schedule';
import { LoggerModule } from 'nestjs-pino';
import { AccountsModule } from './accounts/accounts.module';
import { validateWorkerEnv, type WorkerEnv } from './config/env.schema';
import { DatabaseModule } from './database/database.module';
import { DexModule } from './dex/dex.module';
import { ImportsModule } from './imports/imports.module';
import { MessagingModule } from './messaging/messaging.module';
import { SystemPingConsumer } from './system/system-ping.consumer';

@Module({
	imports: [
		ConfigModule.forRoot({
			isGlobal: true,
			cache: true,
			envFilePath: [path.resolve(process.cwd(), '.env'), path.resolve(process.cwd(), '../../.env')],
			validate: validateWorkerEnv,
		}),
		LoggerModule.forRootAsync({
			inject: [ConfigService],
			useFactory: (config: ConfigService<WorkerEnv, true>) => ({
				pinoHttp: {
					level: config.get('LOG_LEVEL', { infer: true }),
					transport:
						config.get('NODE_ENV', { infer: true }) === 'development'
							? { target: 'pino-pretty', options: { singleLine: true } }
							: undefined,
				},
			}),
		}),
		MessagingModule,
		DatabaseModule,
		ImportsModule,
		DexModule,
		AccountsModule,
		ScheduleModule.forRoot(),
	],
	providers: [SystemPingConsumer],
})
export class WorkerModule {}
