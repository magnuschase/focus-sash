import { Inject, Injectable } from '@nestjs/common';
import { ROUTING_KEY, type ImportJobError, type ImportProgressEvent } from '@focus-sash/contracts';
import { HttpError } from '@focus-sash/integrations';
import { InjectPinoLogger, PinoLogger } from 'nestjs-pino';
import type { IClock } from '../clock/Clock.interface';
import { CLOCK } from '../clock/clock.provider';
import type { IEventPublisher } from '../messaging/EventPublisher.interface';
import { EVENT_PUBLISHER } from '../messaging/messaging.tokens';
import { EntryNotFound, TournamentSyncService } from '../tournaments/tournament-sync.service';
import { ImportsRepository, type ImportJobRecord } from './imports.repository';

const toTournamentError = (error: unknown): ImportJobError => {
	if (error instanceof EntryNotFound) {
		return { code: 'TOURNAMENT_NOT_FOUND', message: 'The tournament is not among your imports' };
	}
	if (error instanceof HttpError) {
		const pokedata = error.url.includes('pokedata.ovh');
		return {
			code: pokedata ? 'POKEDATA_UNAVAILABLE' : 'LIMITLESS_UNAVAILABLE',
			message: `${pokedata ? 'Pokedata' : 'Limitless'} answered with HTTP ${error.status}`,
		};
	}
	return { code: 'IMPORT_FAILED', message: 'The import stopped unexpectedly' };
};

/**
 * Runs a claimed tournament import job: syncs the user's entry of the tournament, counting each of
 * their finished rounds as imported (a new match), skipped (one they have) or failed, and announces
 * every step on `import.progress`.
 */
@Injectable()
export class LimitlessImportService {
	constructor(
		private readonly importsRepository: ImportsRepository,
		private readonly tournamentSync: TournamentSyncService,
		@Inject(EVENT_PUBLISHER) private readonly events: IEventPublisher,
		@Inject(CLOCK) private readonly clock: IClock,
		@InjectPinoLogger('LimitlessImportService') private readonly logger: PinoLogger
	) {}

	async run(job: ImportJobRecord) {
		try {
			const tournamentId =
				job.payload && 'tournamentId' in job.payload ? job.payload.tournamentId : null;
			if (!tournamentId) {
				throw new EntryNotFound(`Import ${job.id} names no tournament`);
			}
			const result = await this.tournamentSync.sync(job.userId, tournamentId, {
				onTotal: async (total) => {
					await this.importsRepository.setJobTotal(job.id, total);
					await this.publishProgress(job);
				},
				onRound: async (outcome) => {
					await this.importsRepository.countRound(job.id, outcome);
					await this.publishProgress(job);
				},
			});
			const nothingImported = result.IMPORTED + result.SKIPPED === 0;
			await this.importsRepository.finishJob(
				job,
				result.total > 0 && nothingImported ? 'FAILED' : 'SUCCEEDED',
				this.clock.now()
			);
		} catch (error) {
			this.logger.error({ err: error, jobId: job.id }, 'Tournament import failed');
			await this.importsRepository.finishJob(
				job,
				'FAILED',
				this.clock.now(),
				toTournamentError(error)
			);
		}
		await this.publishProgress(job);
	}

	private async publishProgress(job: ImportJobRecord) {
		const event: ImportProgressEvent = { jobId: job.id, userId: job.userId };
		try {
			await this.events.publish(ROUTING_KEY.ImportProgress, event);
		} catch (error) {
			// Progress is saved in the database either way; the browser can still poll it.
			this.logger.warn({ err: error, jobId: job.id }, 'Could not publish import progress');
		}
	}
}
