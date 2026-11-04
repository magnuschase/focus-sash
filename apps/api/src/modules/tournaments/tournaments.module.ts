import { Module } from '@nestjs/common';
import {
	fetchLimitlessDetails,
	fetchLimitlessStandings,
	fetchLimitlessTournaments,
} from '@focus-sash/integrations';
import { ImportsModule } from '../imports/imports.module';
import type { ILimitlessSource } from './LimitlessSource.interface';
import { TournamentsController } from './tournaments.controller';
import { TournamentsRepository } from './tournaments.repository';
import { TournamentsService } from './tournaments.service';
import { LIMITLESS_SOURCE, TOURNAMENTS_REPOSITORY } from './tournaments.tokens';

const limitless: ILimitlessSource = {
	tournaments: (query) => fetchLimitlessTournaments(query),
	details: (tournamentId) => fetchLimitlessDetails(tournamentId),
	standings: (tournamentId) => fetchLimitlessStandings(tournamentId),
};

@Module({
	imports: [ImportsModule],
	controllers: [TournamentsController],
	providers: [
		TournamentsService,
		{ provide: TOURNAMENTS_REPOSITORY, useClass: TournamentsRepository },
		{ provide: LIMITLESS_SOURCE, useValue: limitless },
	],
})
export class TournamentsModule {}
