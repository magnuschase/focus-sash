import { Module } from '@nestjs/common';
import { MatchesModule } from '../matches/matches.module';
import { VsRecorderController } from './vs-recorder.controller';
import { VsRecorderRepository } from './vs-recorder.repository';
import { VsRecorderService } from './vs-recorder.service';
import { VS_RECORDER_REPOSITORY } from './vs-recorder.tokens';

@Module({
	imports: [MatchesModule],
	controllers: [VsRecorderController],
	providers: [
		VsRecorderService,
		{ provide: VS_RECORDER_REPOSITORY, useClass: VsRecorderRepository },
	],
})
export class VsRecorderModule {}
