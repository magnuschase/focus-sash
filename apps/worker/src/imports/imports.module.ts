import { Module } from '@nestjs/common';
import { fetchShowdownReplay, searchShowdownReplays } from '@focus-sash/integrations';
import { clockProvider } from '../clock/clock.provider';
import { createConcurrencyLimiter } from './createConcurrencyLimiter';
import { TournamentsModule } from '../tournaments/tournaments.module';
import { ImportJobRunner } from './import-job-runner.service';
import { ImportQueueJob } from './import-queue.job';
import { ImportQueue } from './import-queue.service';
import { ImportsRepository } from './imports.repository';
import { SHOWDOWN_SOURCE } from './imports.tokens';
import { LimitlessImportConsumer } from './limitless-import.consumer';
import { LimitlessImportService } from './limitless-import.service';
import { ShowdownImportConsumer } from './showdown-import.consumer';
import { ShowdownImportService } from './showdown-import.service';
import type { IShowdownSource } from './ShowdownSource.interface';

/** Requests to Pokémon Showdown at the same time, across every import this worker runs. */
const SHOWDOWN_REQUESTS_AT_ONCE = 6;
const limit = createConcurrencyLimiter(SHOWDOWN_REQUESTS_AT_ONCE);

const showdownSource: IShowdownSource = {
	fetchReplay: (ref) => limit(() => fetchShowdownReplay(ref)),
	searchReplays: (query) => limit(() => searchShowdownReplays(query)),
};

@Module({
	imports: [TournamentsModule],
	providers: [
		ShowdownImportConsumer,
		ShowdownImportService,
		LimitlessImportConsumer,
		LimitlessImportService,
		ImportJobRunner,
		ImportQueue,
		ImportQueueJob,
		ImportsRepository,
		clockProvider,
		{ provide: SHOWDOWN_SOURCE, useValue: showdownSource },
	],
})
export class ImportsModule {}
