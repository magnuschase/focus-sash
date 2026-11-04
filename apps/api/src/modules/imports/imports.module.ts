import { Module } from '@nestjs/common';
import { ImportEventsBus } from './import-events.bus';
import { ImportProgressConsumer } from './import-progress.consumer';
import { ImportsController } from './imports.controller';
import { ImportsRepository } from './imports.repository';
import { ImportsService } from './imports.service';
import { IMPORTS_REPOSITORY } from './imports.tokens';

@Module({
	controllers: [ImportsController],
	providers: [
		ImportsService,
		ImportEventsBus,
		ImportProgressConsumer,
		{ provide: IMPORTS_REPOSITORY, useClass: ImportsRepository },
	],
	exports: [ImportsService],
})
export class ImportsModule {}
