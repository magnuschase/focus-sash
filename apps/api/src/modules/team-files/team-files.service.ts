import { Inject, Injectable } from '@nestjs/common';
import type { TeamFile } from '@focus-sash/contracts';
import { CLOCK } from '../../common/clock/clock.provider';
import type { IClock } from '../../common/clock/Clock.interface';
import { ConflictError } from '../../common/errors/ConflictError';
import { NotFoundError } from '../../common/errors/NotFoundError';
import { toTeamFile } from './toTeamFile';
import { TEAM_FILES_REPOSITORY } from './team-files.tokens';
import type { ITeamFilesRepository } from './TeamFilesRepository.interface';

/** Teams in the app's own file format, with everything noted about them, to back up or move. */
@Injectable()
export class TeamFilesService {
	constructor(
		@Inject(TEAM_FILES_REPOSITORY) private readonly teamFilesRepository: ITeamFilesRepository,
		@Inject(CLOCK) private readonly clock: IClock
	) {}

	/** The user's team with its paste, their names and archetypes, matches, tournaments and plans. */
	async exportTeam(userId: string, teamId: string): Promise<TeamFile> {
		const team = await this.teamFilesRepository.findTeam(userId, teamId);
		if (!team) {
			throw new NotFoundError('Team not found', 'TEAM_NOT_FOUND');
		}
		if (!team.pasteText) {
			throw new ConflictError(
				'The team has no paste to export: import it again from its paste first.',
				'TEAM_HAS_NO_PASTE'
			);
		}
		const [aliases, archetypes, matches, tournaments, plannedOpponents] = await Promise.all([
			this.teamFilesRepository.findAliases(userId),
			this.teamFilesRepository.findOwnArchetypes(userId, team.formatId),
			this.teamFilesRepository.findMatches(userId, teamId),
			this.teamFilesRepository.findTournaments(userId, teamId),
			this.teamFilesRepository.findPlannedOpponents(teamId),
		]);
		return toTeamFile({
			team,
			pasteText: team.pasteText,
			aliases,
			archetypes,
			matches,
			tournaments,
			plannedOpponents,
			exportedAt: this.clock.now(),
		});
	}
}
