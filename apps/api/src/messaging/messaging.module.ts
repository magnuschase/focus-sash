import { RabbitMQModule, type RabbitMQConfig } from '@golevelup/nestjs-rabbitmq';
import { Global, Module } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { EXCHANGE } from '@focus-sash/contracts';
import type { Env } from '../config/env.schema';
import { AmqpJobPublisher } from './amqp-job.publisher';
import { JOB_PUBLISHER } from './messaging.tokens';

/**
 * RabbitMQ connection of the API. It does not wait for the broker on startup: everything except
 * imports works without it, and the connection keeps retrying in the background.
 */
@Global()
@Module({
	imports: [
		RabbitMQModule.forRootAsync({
			inject: [ConfigService],
			useFactory: (config: ConfigService<Env, true>): RabbitMQConfig => {
				// Read into a typed constant: as a direct `uri:` value the getter is inferred as `any`.
				const uri: string = config.get('RABBITMQ_URL', { infer: true });
				return {
					uri,
					exchanges: [
						{ name: EXCHANGE.Jobs, type: 'topic' },
						{ name: EXCHANGE.Events, type: 'topic' },
					],
					connectionInitOptions: { wait: false },
				};
			},
		}),
	],
	providers: [{ provide: JOB_PUBLISHER, useClass: AmqpJobPublisher }],
	exports: [JOB_PUBLISHER],
})
export class MessagingModule {}
