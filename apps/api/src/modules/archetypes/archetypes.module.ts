import { Module } from '@nestjs/common';
import { ArchetypesBootstrapService } from './archetypes-bootstrap.service';
import { ArchetypesController } from './archetypes.controller';
import { ArchetypesRepository } from './archetypes.repository';
import { ArchetypesService } from './archetypes.service';
import { ARCHETYPES_REPOSITORY } from './archetypes.tokens';

@Module({
	controllers: [ArchetypesController],
	providers: [
		ArchetypesService,
		ArchetypesBootstrapService,
		{ provide: ARCHETYPES_REPOSITORY, useClass: ArchetypesRepository },
	],
	exports: [ArchetypesService],
})
export class ArchetypesModule {}
