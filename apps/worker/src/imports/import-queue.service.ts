import { Inject, Injectable } from '@nestjs/common';
import { InjectPinoLogger, PinoLogger } from 'nestjs-pino';
import type { IClock } from '../clock/Clock.interface';
import { CLOCK } from '../clock/clock.provider';
import { ImportsRepository } from './imports.repository';
import { ShowdownImportService } from './showdown-import.service';

/**
 * Runs each user's imports one at a time, oldest first, and different users' imports side by side.
 * The database is the queue: a RabbitMQ message or the periodic sweep only wakes it up for a user.
 */
@Injectable()
export class ImportQueue {
	private readonly draining = new Set<string>();

	/** Users woken while their queue was being worked through: check it once more before stopping. */
	private readonly wokenWhileDraining = new Set<string>();

	constructor(
		private readonly importsRepository: ImportsRepository,
		private readonly importService: ShowdownImportService,
		@Inject(CLOCK) private readonly clock: IClock,
		@InjectPinoLogger('ImportQueue') private readonly logger: PinoLogger
	) {}

	/** Starts working through the user's queue in the background, unless this worker already is. */
	wake(userId: string) {
		if (this.draining.has(userId)) {
			this.wokenWhileDraining.add(userId);
			return;
		}
		this.draining.add(userId);
		this.drain(userId).catch((error: unknown) => {
			this.draining.delete(userId);
			this.logger.error({ err: error, userId }, 'Import queue stopped');
		});
	}

	private async drain(userId: string) {
		for (;;) {
			this.wokenWhileDraining.delete(userId);
			// eslint-disable-next-line no-await-in-loop -- a user's imports run one after another
			const job = await this.importsRepository.claimNextJob(userId, this.clock.now());
			if (job) {
				// eslint-disable-next-line no-await-in-loop -- a user's imports run one after another
				await this.importService.run(job);
			} else if (!this.wokenWhileDraining.has(userId)) {
				// Removed in the same tick as the last check, so a later wake starts a new drain.
				this.draining.delete(userId);
				return;
			}
		}
	}
}
