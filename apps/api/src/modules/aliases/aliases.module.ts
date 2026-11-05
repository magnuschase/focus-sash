import { Module } from '@nestjs/common';
import { AliasesController } from './aliases.controller';
import { AliasesRepository } from './aliases.repository';
import { AliasesService } from './aliases.service';
import { ALIASES_REPOSITORY } from './aliases.tokens';

@Module({
	controllers: [AliasesController],
	providers: [AliasesService, { provide: ALIASES_REPOSITORY, useClass: AliasesRepository }],
	exports: [AliasesService],
})
export class AliasesModule {}
