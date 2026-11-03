import { Inject, Injectable, type OnApplicationBootstrap } from '@nestjs/common';
import { Interval } from '@nestjs/schedule';
import { ROUTING_KEY, type ImportProgressEvent } from '@focus-sash/contracts';
import { InjectPinoLogger, PinoLogger } from 'nestjs-pino';
import type { IClock } from '../clock/Clock.interface';
import { CLOCK } from '../clock/clock.provider';
import type { IEventPublisher } from '../messaging/EventPublisher.interface';
import { EVENT_PUBLISHER } from '../messaging/messaging.tokens';
import { ImportQueue } from './import-queue.service';
import { ImportsRepository } from './imports.repository';

/** A running import without a heartbeat for this long lost its worker (heartbeats come every 20 s). */
export const STALLED_AFTER_MS = 2 * 60 * 1000;
/** Runs of a job before it is failed instead of resumed once more. */
export const MAX_ATTEMPTS = 3;
const SWEEP_EVERY_MS = 30_000;

/**
 * Keeps the import queue moving without relying on messages: on start-up and every SWEEP_EVERY_MS
 * it takes back imports whose worker died (they resume where they stopped) and starts the queue of
 * every user with imports waiting, e.g. after a lost message or a restart.
 */
@Injectable()
export class ImportQueueJob implements OnApplicationBootstrap {
	constructor(
		private readonly importsRepository: ImportsRepository,
		private readonly importQueue: ImportQueue,
		@Inject(EVENT_PUBLISHER) private readonly events: IEventPublisher,
		@Inject(CLOCK) private readonly clock: IClock,
		@InjectPinoLogger('ImportQueueJob') private readonly logger: PinoLogger
	) {}

	onApplicationBootstrap() {
		this.sweep().catch(() => undefined);
	}

	@Interval(SWEEP_EVERY_MS)
	async sweep() {
		try {
			const now = this.clock.now();
			const { failed, requeued } = await this.importsRepository.requeueStalledJobs(
				new Date(now.getTime() - STALLED_AFTER_MS),
				now,
				MAX_ATTEMPTS
			);
			if (failed.length || requeued.length) {
				this.logger.warn(
					{ failed: failed.map((job) => job.id), requeued: requeued.map((job) => job.id) },
					'Took back stalled imports'
				);
				await Promise.all([...failed, ...requeued].map((job) => this.announce(job)));
			}
			const waiting = await this.importsRepository.findWaitingUsers();
			waiting.forEach((userId) => this.importQueue.wake(userId));
		} catch (error) {
			this.logger.error({ err: error }, 'Import queue sweep failed');
		}
	}

	private async announce({ id, userId }: { id: string; userId: string }) {
		const event: ImportProgressEvent = { jobId: id, userId };
		await this.events.publish(ROUTING_KEY.ImportProgress, event).catch(() => undefined);
	}
}
