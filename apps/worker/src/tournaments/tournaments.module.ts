import { Module } from '@nestjs/common';
import {
	fetchLimitlessDetails,
	fetchLimitlessPairings,
	fetchLimitlessStandings,
} from '@focus-sash/integrations';
import { clockProvider } from '../clock/clock.provider';
import type { ILimitlessSource } from './LimitlessSource.interface';
import { TournamentSyncJob } from './tournament-sync.job';
import { TournamentSyncService } from './tournament-sync.service';
import { LIMITLESS_SOURCE } from './tournaments.tokens';
import { TournamentsRepository } from './tournaments.repository';

const limitless: ILimitlessSource = {
	details: (tournamentId) => fetchLimitlessDetails(tournamentId),
	standings: (tournamentId) => fetchLimitlessStandings(tournamentId),
	pairings: (tournamentId) => fetchLimitlessPairings(tournamentId),
};

@Module({
	providers: [
		TournamentSyncService,
		TournamentSyncJob,
		TournamentsRepository,
		clockProvider,
		{ provide: LIMITLESS_SOURCE, useValue: limitless },
	],
	exports: [TournamentSyncService],
})
export class TournamentsModule {}
