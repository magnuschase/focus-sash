import { Inject, Injectable } from '@nestjs/common';
import { Interval } from '@nestjs/schedule';
import { InjectPinoLogger, PinoLogger } from 'nestjs-pino';
import type { IClock } from '../clock/Clock.interface';
import { CLOCK } from '../clock/clock.provider';
import { TournamentSyncService } from './tournament-sync.service';
import { TournamentsRepository } from './tournaments.repository';

/** How often followed tournaments are synced. */
export const SYNC_EVERY_MS = 3 * 60 * 1000;
/** A tournament still not seen finished this long after its start is not followed any more. */
export const FOLLOW_FOR_MS = 3 * 24 * 60 * 60 * 1000;

/**
 * Live sync: every SYNC_EVERY_MS, imports the new rounds of every followed tournament, one
 * tournament after another to go easy on their sources. Finished tournaments stop being followed.
 */
@Injectable()
export class TournamentSyncJob {
	private running = false;

	constructor(
		private readonly tournamentsRepository: TournamentsRepository,
		private readonly tournamentSync: TournamentSyncService,
		@Inject(CLOCK) private readonly clock: IClock,
		@InjectPinoLogger('TournamentSyncJob') private readonly logger: PinoLogger
	) {}

	@Interval(SYNC_EVERY_MS)
	async syncFollowed() {
		// A slow run is not overlapped by the next one.
		if (this.running) {
			return;
		}
		this.running = true;
		try {
			const entries = await this.tournamentsRepository.findFollowedEntries();
			for (const entry of entries) {
				const { userId, tournamentId } = entry;
				if (this.clock.now().getTime() - entry.startsAt.getTime() > FOLLOW_FOR_MS) {
					// eslint-disable-next-line no-await-in-loop -- one tournament after another
					await this.tournamentsRepository.updateEntry(userId, tournamentId, { followed: false });
				} else {
					// eslint-disable-next-line no-await-in-loop -- one tournament after another
					await this.tournamentSync.sync(userId, tournamentId).then(
						(result) =>
							this.logger.info({ userId, tournamentId, ...result }, 'Synced a tournament'),
						(error: unknown) =>
							this.logger.warn({ err: error, userId, tournamentId }, 'Could not sync a tournament')
					);
				}
			}
		} catch (error) {
			this.logger.error({ err: error }, 'Tournament sync failed');
		} finally {
			this.running = false;
		}
	}
}
