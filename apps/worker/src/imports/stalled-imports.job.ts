import { Inject, Injectable } from '@nestjs/common';
import { Interval } from '@nestjs/schedule';
import { ROUTING_KEY, type ImportProgressEvent } from '@focus-sash/contracts';
import { InjectPinoLogger, PinoLogger } from 'nestjs-pino';
import type { IClock } from '../clock/Clock.interface';
import { CLOCK } from '../clock/clock.provider';
import type { IEventPublisher } from '../messaging/EventPublisher.interface';
import { EVENT_PUBLISHER } from '../messaging/messaging.tokens';
import { ImportsRepository } from './imports.repository';

/** An import making no progress for this long is considered dead. */
export const STALLED_AFTER_MS = 15 * 60 * 1000;

/**
 * Fails imports whose message was lost or whose worker died, so they stop blocking the user's next
 * import (only one unfinished import per user is allowed).
 */
@Injectable()
export class StalledImportsJob {
	constructor(
		private readonly importsRepository: ImportsRepository,
		@Inject(EVENT_PUBLISHER) private readonly events: IEventPublisher,
		@Inject(CLOCK) private readonly clock: IClock,
		@InjectPinoLogger('StalledImportsJob') private readonly logger: PinoLogger
	) {}

	@Interval(60_000)
	async failStalledImports() {
		const now = this.clock.now();
		const failed = await this.importsRepository.failStalledJobs(
			new Date(now.getTime() - STALLED_AFTER_MS),
			now
		);
		if (!failed.length) {
			return;
		}
		this.logger.warn({ jobIds: failed.map((job) => job.id) }, 'Failed stalled import jobs');
		await Promise.all(
			failed.map(async ({ id, userId }) => {
				const event: ImportProgressEvent = { jobId: id, userId };
				await this.events.publish(ROUTING_KEY.ImportProgress, event).catch(() => undefined);
			})
		);
	}
}
