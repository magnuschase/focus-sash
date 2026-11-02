import { AmqpConnection, RabbitSubscribe } from '@golevelup/nestjs-rabbitmq';
import { Injectable } from '@nestjs/common';
import { EXCHANGE, ROUTING_KEY, SystemPingSchema } from '@focus-sash/contracts';
import { InjectPinoLogger, PinoLogger } from 'nestjs-pino';

/**
 * Smoke-test consumer proving the API → RabbitMQ → worker path. The import consumers
 * (import.showdown, import.limitless, archetypes.retag) follow the same pattern in later stages.
 */
@Injectable()
export class SystemPingConsumer {
	constructor(
		private readonly amqp: AmqpConnection,
		@InjectPinoLogger('SystemPingConsumer') private readonly logger: PinoLogger
	) {}

	@RabbitSubscribe({
		exchange: EXCHANGE.Jobs,
		routingKey: ROUTING_KEY.SystemPing,
		queue: 'worker.system.ping',
	})
	async handlePing(message: unknown) {
		const ping = SystemPingSchema.parse(message);
		this.logger.info({ ping }, 'Received system.ping');
		await this.amqp.publish(EXCHANGE.Events, ROUTING_KEY.SystemPong, {
			requestedAt: ping.requestedAt,
			handledAt: new Date().toISOString(),
		});
	}
}
