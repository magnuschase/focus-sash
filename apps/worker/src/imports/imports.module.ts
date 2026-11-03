import { Module } from '@nestjs/common';
import { fetchShowdownReplay, searchShowdownReplays } from '@focus-sash/integrations';
import { clockProvider } from '../clock/clock.provider';
import { ImportsRepository } from './imports.repository';
import { SHOWDOWN_SOURCE } from './imports.tokens';
import { ShowdownImportConsumer } from './showdown-import.consumer';
import { ShowdownImportService } from './showdown-import.service';
import { StalledImportsJob } from './stalled-imports.job';
import type { IShowdownSource } from './ShowdownSource.interface';

const showdownSource: IShowdownSource = {
	fetchReplay: (ref) => fetchShowdownReplay(ref),
	searchReplays: (query) => searchShowdownReplays(query),
};

@Module({
	providers: [
		ShowdownImportConsumer,
		ShowdownImportService,
		StalledImportsJob,
		ImportsRepository,
		clockProvider,
		{ provide: SHOWDOWN_SOURCE, useValue: showdownSource },
	],
})
export class ImportsModule {}
