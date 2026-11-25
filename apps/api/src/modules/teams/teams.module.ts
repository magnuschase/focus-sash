import { Module } from '@nestjs/common';
import { fetchPokepaste, uploadPokepaste } from '@focus-sash/integrations';
import type { PasteSource } from './PasteSource.type';
import type { PasteUploader } from './PasteUploader.type';
import { TeamsController } from './teams.controller';
import { TeamsRepository } from './teams.repository';
import { TeamsService } from './teams.service';
import { PASTE_SOURCE, PASTE_UPLOADER, TEAMS_REPOSITORY } from './teams.tokens';

const pokepasteSource: PasteSource = (pasteId) => fetchPokepaste(pasteId);
const pokepasteUploader: PasteUploader = (upload) => uploadPokepaste(upload);

@Module({
	controllers: [TeamsController],
	providers: [
		TeamsService,
		{ provide: TEAMS_REPOSITORY, useClass: TeamsRepository },
		{ provide: PASTE_SOURCE, useValue: pokepasteSource },
		{ provide: PASTE_UPLOADER, useValue: pokepasteUploader },
	],
	exports: [TeamsService],
})
export class TeamsModule {}
