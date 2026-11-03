import { Module } from '@nestjs/common';
import { ImportsController } from './imports.controller';
import { ImportsRepository } from './imports.repository';
import { ImportsService } from './imports.service';
import { IMPORTS_REPOSITORY } from './imports.tokens';

@Module({
	controllers: [ImportsController],
	providers: [ImportsService, { provide: IMPORTS_REPOSITORY, useClass: ImportsRepository }],
})
export class ImportsModule {}
