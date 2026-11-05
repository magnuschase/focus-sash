import { Module } from '@nestjs/common';
import { fetchPokepaste } from '@focus-sash/integrations';
import type { PasteSource } from './PasteSource.type';
import { TeamsController } from './teams.controller';
import { TeamsRepository } from './teams.repository';
import { TeamsService } from './teams.service';
import { PASTE_SOURCE, TEAMS_REPOSITORY } from './teams.tokens';

const pokepasteSource: PasteSource = (pasteId) => fetchPokepaste(pasteId);

@Module({
	controllers: [TeamsController],
	providers: [
		TeamsService,
		{ provide: TEAMS_REPOSITORY, useClass: TeamsRepository },
		{ provide: PASTE_SOURCE, useValue: pokepasteSource },
	],
	exports: [TeamsService],
})
export class TeamsModule {}
