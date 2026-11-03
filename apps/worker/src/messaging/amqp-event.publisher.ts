import { AmqpConnection } from '@golevelup/nestjs-rabbitmq';
import { Injectable } from '@nestjs/common';
import { EXCHANGE, type RoutingKey } from '@focus-sash/contracts';
import type { IEventPublisher } from './EventPublisher.interface';

@Injectable()
export class AmqpEventPublisher implements IEventPublisher {
	constructor(private readonly amqp: AmqpConnection) {}

	async publish(routingKey: RoutingKey, message: object) {
		await this.amqp.publish(EXCHANGE.Events, routingKey, message);
	}
}
