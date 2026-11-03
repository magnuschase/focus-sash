import { RabbitSubscribe } from '@golevelup/nestjs-rabbitmq';
import { Injectable } from '@nestjs/common';
import { EXCHANGE, ImportJobMessageSchema, ROUTING_KEY } from '@focus-sash/contracts';
import { InjectPinoLogger, PinoLogger } from 'nestjs-pino';
import { ShowdownImportService } from './showdown-import.service';

@Injectable()
export class ShowdownImportConsumer {
	constructor(
		private readonly importService: ShowdownImportService,
		@InjectPinoLogger('ShowdownImportConsumer') private readonly logger: PinoLogger
	) {}

	/** Always acknowledges: failures are recorded on the job, so a redelivery would not help. */
	@RabbitSubscribe({
		exchange: EXCHANGE.Jobs,
		routingKey: ROUTING_KEY.ImportShowdown,
		queue: 'worker.import.showdown',
		queueOptions: { durable: true },
	})
	async handle(message: unknown) {
		const parsed = ImportJobMessageSchema.safeParse(message);
		if (!parsed.success) {
			this.logger.warn({ message }, 'Dropping a malformed import message');
			return;
		}
		try {
			await this.importService.run(parsed.data.jobId);
		} catch (error) {
			this.logger.error({ err: error, jobId: parsed.data.jobId }, 'Import job crashed');
		}
	}
}
