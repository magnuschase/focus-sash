import path from 'node:path';
import { RabbitMQModule, type RabbitMQConfig } from '@golevelup/nestjs-rabbitmq';
import { Module } from '@nestjs/common';
import { ConfigModule, ConfigService } from '@nestjs/config';
import { ScheduleModule } from '@nestjs/schedule';
import { EXCHANGE } from '@focus-sash/contracts';
import { LoggerModule } from 'nestjs-pino';
import { validateWorkerEnv, type WorkerEnv } from './config/env.schema';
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
		RabbitMQModule.forRootAsync({
			inject: [ConfigService],
			useFactory: (config: ConfigService<WorkerEnv, true>): RabbitMQConfig => {
				// Read into a typed constant: as a direct `uri:` value the getter is inferred as `any`.
				const uri: string = config.get('RABBITMQ_URL', { infer: true });
				return {
					uri,
					exchanges: [
						{ name: EXCHANGE.Jobs, type: 'topic' },
						{ name: EXCHANGE.Events, type: 'topic' },
					],
					connectionInitOptions: { wait: true, timeout: 30_000 },
				};
			},
		}),
		ScheduleModule.forRoot(),
	],
	providers: [SystemPingConsumer],
})
export class WorkerModule {}
