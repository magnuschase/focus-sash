import { RabbitSubscribe } from '@golevelup/nestjs-rabbitmq';
import { Injectable } from '@nestjs/common';
import { EXCHANGE, ImportJobMessageSchema, ROUTING_KEY } from '@focus-sash/contracts';
import { InjectPinoLogger, PinoLogger } from 'nestjs-pino';
import { ImportQueue } from './import-queue.service';
import { ImportsRepository } from './imports.repository';

@Injectable()
export class LimitlessImportConsumer {
	constructor(
		private readonly importsRepository: ImportsRepository,
		private readonly importQueue: ImportQueue,
		@InjectPinoLogger('LimitlessImportConsumer') private readonly logger: PinoLogger
	) {}

	/**
	 * Wakes the owner's import queue for a tournament import. Acknowledges right away: the job waits in the database and the owner's queue runs it in the
	 * background (a long import would outlast RabbitMQ's delivery acknowledgement timeout).
	 */
	@RabbitSubscribe({
		exchange: EXCHANGE.Jobs,
		routingKey: ROUTING_KEY.ImportLimitless,
		queue: 'worker.import.limitless',
		queueOptions: { durable: true },
	})
	async handle(message: unknown) {
		const parsed = ImportJobMessageSchema.safeParse(message);
		if (!parsed.success) {
			this.logger.warn({ message }, 'Dropping a malformed import message');
			return;
		}
		try {
			const userId = await this.importsRepository.findJobOwner(parsed.data.jobId);
			if (userId) {
				this.importQueue.wake(userId);
			}
		} catch (error) {
			// The periodic sweep starts the job anyway.
			this.logger.error(
				{ err: error, jobId: parsed.data.jobId },
				'Could not wake the import queue'
			);
		}
	}
}
