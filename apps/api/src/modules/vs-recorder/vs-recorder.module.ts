import { Module } from '@nestjs/common';
import { VsRecorderExportSchema } from '@focus-sash/contracts';
import { fetchJson, vsRecorderExportUrl } from '@focus-sash/integrations';
import { AliasesModule } from '../aliases/aliases.module';
import { ImportsModule } from '../imports/imports.module';
import { MatchesModule } from '../matches/matches.module';
import { PlannerModule } from '../planner/planner.module';
import { TeamsModule } from '../teams/teams.module';
import { VsRecorderController } from './vs-recorder.controller';
import { VsRecorderRepository } from './vs-recorder.repository';
import { VsRecorderService } from './vs-recorder.service';
import { VS_RECORDER_REPOSITORY, VS_RECORDER_SOURCE } from './vs-recorder.tokens';
import type { IVsRecorderSource } from './VsRecorderSource.interface';

const vsRecorder: IVsRecorderSource = {
	exportByCode: (code) => fetchJson(vsRecorderExportUrl(code), VsRecorderExportSchema),
};

@Module({
	imports: [MatchesModule, TeamsModule, PlannerModule, AliasesModule, ImportsModule],
	controllers: [VsRecorderController],
	providers: [
		VsRecorderService,
		{ provide: VS_RECORDER_REPOSITORY, useClass: VsRecorderRepository },
		{ provide: VS_RECORDER_SOURCE, useValue: vsRecorder },
	],
})
export class VsRecorderModule {}
