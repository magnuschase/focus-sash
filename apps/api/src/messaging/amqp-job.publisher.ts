import { AmqpConnection } from '@golevelup/nestjs-rabbitmq';
import { Injectable } from '@nestjs/common';
import { EXCHANGE, type RoutingKey } from '@focus-sash/contracts';
import type { IJobPublisher } from './JobPublisher.interface';

const PUBLISH_TIMEOUT_MS = 5_000;

@Injectable()
export class AmqpJobPublisher implements IJobPublisher {
	constructor(private readonly amqp: AmqpConnection) {}

	async publish(routingKey: RoutingKey, message: object) {
		let timer: NodeJS.Timeout | undefined;
		// While disconnected the channel buffers messages forever, so give up after a few seconds.
		const timeout = new Promise<never>((_resolve, reject) => {
			timer = setTimeout(
				() => reject(new Error('Publishing to RabbitMQ timed out')),
				PUBLISH_TIMEOUT_MS
			);
		});
		try {
			await Promise.race([
				this.amqp.publish(EXCHANGE.Jobs, routingKey, message, { persistent: true }),
				timeout,
			]);
		} finally {
			clearTimeout(timer);
		}
	}
}
