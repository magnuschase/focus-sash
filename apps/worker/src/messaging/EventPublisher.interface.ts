import type { RoutingKey } from '@focus-sash/contracts';

export interface IEventPublisher {
	publish(routingKey: RoutingKey, message: object): Promise<void>;
}
