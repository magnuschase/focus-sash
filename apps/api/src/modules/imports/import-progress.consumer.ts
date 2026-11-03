import { RabbitSubscribe } from '@golevelup/nestjs-rabbitmq';
import { Injectable } from '@nestjs/common';
import { EXCHANGE, ImportProgressEventSchema, ROUTING_KEY } from '@focus-sash/contracts';
import { ImportEventsBus } from './import-events.bus';

@Injectable()
export class ImportProgressConsumer {
	constructor(private readonly bus: ImportEventsBus) {}

	/** Every API instance gets its own temporary queue, so each one sees every event. */
	@RabbitSubscribe({
		exchange: EXCHANGE.Events,
		routingKey: ROUTING_KEY.ImportProgress,
		queueOptions: { exclusive: true, autoDelete: true, durable: false },
	})
	handle(message: unknown) {
		const parsed = ImportProgressEventSchema.safeParse(message);
		if (parsed.success) {
			this.bus.emit(parsed.data);
		}
	}
}
