import { Module } from '@nestjs/common';
import { ArchetypesController } from './archetypes.controller';
import { ArchetypesRepository } from './archetypes.repository';
import { ArchetypesService } from './archetypes.service';
import { ARCHETYPES_REPOSITORY } from './archetypes.tokens';

@Module({
	controllers: [ArchetypesController],
	providers: [
		ArchetypesService,
		{ provide: ARCHETYPES_REPOSITORY, useClass: ArchetypesRepository },
	],
	exports: [ArchetypesService],
})
export class ArchetypesModule {}
