import { Module } from '@nestjs/common';
import {
	fetchLimitlessDetails,
	fetchLimitlessPairings,
	fetchLimitlessStandings,
	fetchPokedataTournament,
} from '@focus-sash/integrations';
import { clockProvider } from '../clock/clock.provider';
import type { ILimitlessSource } from './LimitlessSource.interface';
import type { IPokedataSource } from './PokedataSource.interface';
import { TournamentSyncJob } from './tournament-sync.job';
import { TournamentSyncService } from './tournament-sync.service';
import { LIMITLESS_SOURCE, POKEDATA_SOURCE } from './tournaments.tokens';
import { TournamentsRepository } from './tournaments.repository';

const limitless: ILimitlessSource = {
	details: (tournamentId) => fetchLimitlessDetails(tournamentId),
	standings: (tournamentId) => fetchLimitlessStandings(tournamentId),
	pairings: (tournamentId) => fetchLimitlessPairings(tournamentId),
};

const pokedata: IPokedataSource = {
	tournament: (tournamentId) => fetchPokedataTournament(tournamentId),
};

@Module({
	providers: [
		TournamentSyncService,
		TournamentSyncJob,
		TournamentsRepository,
		clockProvider,
		{ provide: LIMITLESS_SOURCE, useValue: limitless },
		{ provide: POKEDATA_SOURCE, useValue: pokedata },
	],
	exports: [TournamentSyncService],
})
export class TournamentsModule {}
