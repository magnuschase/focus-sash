import { RabbitMQModule, type RabbitMQConfig } from '@golevelup/nestjs-rabbitmq';
import { Global, Module } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { EXCHANGE } from '@focus-sash/contracts';
import type { WorkerEnv } from '../config/env.schema';
import { AmqpEventPublisher } from './amqp-event.publisher';
import { EVENT_PUBLISHER } from './messaging.tokens';

/** RabbitMQ connection of the worker: it waits for the broker, since consuming jobs is its whole job. */
@Global()
@Module({
	imports: [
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
	],
	providers: [{ provide: EVENT_PUBLISHER, useClass: AmqpEventPublisher }],
	exports: [RabbitMQModule, EVENT_PUBLISHER],
})
export class MessagingModule {}
