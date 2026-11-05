import { Inject, Injectable } from '@nestjs/common';
import type { VsRecorderExport } from '@focus-sash/contracts';
import { CLOCK } from '../../common/clock/clock.provider';
import type { IClock } from '../../common/clock/Clock.interface';
import { NotFoundError } from '../../common/errors/NotFoundError';
import { TeamFitsService } from '../matches/team-fits.service';
import { toVsRecorderExport } from './toVsRecorderExport';
import { VS_RECORDER_REPOSITORY } from './vs-recorder.tokens';
import type { IVsRecorderRepository } from './VsRecorderRepository.interface';

/** Teams in VS Recorder's export format, to move them between the two apps. */
@Injectable()
export class VsRecorderService {
	constructor(
		@Inject(VS_RECORDER_REPOSITORY) private readonly vsRecorderRepository: IVsRecorderRepository,
		private readonly teamFits: TeamFitsService,
		@Inject(CLOCK) private readonly clock: IClock
	) {}

	/**
	 * The user's team as VS Recorder exports one: its replays (the matches filed outside it left
	 * out, as from its games), Bo3 sets and pasted planned opponents.
	 */
	async exportTeam(userId: string, teamId: string): Promise<VsRecorderExport> {
		const team = await this.vsRecorderRepository.findTeam(userId, teamId);
		if (!team) {
			throw new NotFoundError('Team not found', 'TEAM_NOT_FOUND');
		}
		const outside = await this.teamFits.outsideMatchIds(userId, teamId);
		const [showdownNames, games, plans] = await Promise.all([
			this.vsRecorderRepository.findShowdownNames(userId),
			this.vsRecorderRepository.findReplayGames(userId, teamId, outside),
			this.vsRecorderRepository.findPastedPlans(teamId),
		]);
		const tags = await this.vsRecorderRepository.findTagNames([
			...new Set(games.filter((game) => game.bestOf === 3).map((game) => game.matchId)),
		]);
		return toVsRecorderExport({
			team,
			showdownNames,
			games,
			tags,
			plans,
			exportedAt: this.clock.now(),
		});
	}
}
