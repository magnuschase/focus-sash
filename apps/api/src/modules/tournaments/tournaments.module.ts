import { Module } from '@nestjs/common';
import {
	fetchLimitlessDetails,
	fetchLimitlessStandings,
	fetchLimitlessTournaments,
	fetchPokedataEvents,
	fetchPokedataTournament,
} from '@focus-sash/integrations';
import { ImportsModule } from '../imports/imports.module';
import { cachedFor } from './cachedFor';
import type { ILimitlessSource } from './LimitlessSource.interface';
import type { IPokedataSource } from './PokedataSource.interface';
import { TournamentsController } from './tournaments.controller';
import { TournamentsRepository } from './tournaments.repository';
import { TournamentsService } from './tournaments.service';
import { LIMITLESS_SOURCE, POKEDATA_SOURCE, TOURNAMENTS_REPOSITORY } from './tournaments.tokens';

/** A tournament read in the last minute is not asked for again, e.g. while paging its standings. */
const FRESH_FOR_MS = 60_000;
/** Tournaments a search by name looks through: months of a busy regulation, in one request. */
const SEARCHED_TOURNAMENTS = 1000;

const limitless: ILimitlessSource = {
	tournaments: (query) => fetchLimitlessTournaments(query),
	// Kept for a minute, so typing a search asks Limitless once.
	latestTournaments: cachedFor(FRESH_FOR_MS, (format) =>
		fetchLimitlessTournaments({ format, limit: SEARCHED_TOURNAMENTS })
	),
	details: cachedFor(FRESH_FOR_MS, (tournamentId) => fetchLimitlessDetails(tournamentId)),
	standings: cachedFor(FRESH_FOR_MS, (tournamentId) => fetchLimitlessStandings(tournamentId)),
};

// Kept for a minute too: its list is one page, and each tournament is two files of about 1 MB.
const pokedataEvents = cachedFor(FRESH_FOR_MS, () => fetchPokedataEvents());

const pokedata: IPokedataSource = {
	events: () => pokedataEvents('vgc'),
	tournament: cachedFor(FRESH_FOR_MS, (tournamentId) => fetchPokedataTournament(tournamentId)),
};

@Module({
	imports: [ImportsModule],
	controllers: [TournamentsController],
	providers: [
		TournamentsService,
		{ provide: TOURNAMENTS_REPOSITORY, useClass: TournamentsRepository },
		{ provide: LIMITLESS_SOURCE, useValue: limitless },
		{ provide: POKEDATA_SOURCE, useValue: pokedata },
	],
})
export class TournamentsModule {}
