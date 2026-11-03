import type { RoutingKey } from '@focus-sash/contracts';

export interface IJobPublisher {
	/** Resolves once the broker has the message; rejects when RabbitMQ is unreachable. */
	publish(routingKey: RoutingKey, message: object): Promise<void>;
}
