import { Inject, Injectable } from '@nestjs/common';
import type { PasrsReport, PasrsReportQuery } from '@focus-sash/contracts';
import { toId } from '@focus-sash/integrations';
import { NotFoundError } from '../../common/errors/NotFoundError';
import { computePasrsReport } from './computePasrsReport';
import { collectMonNames, toPasrsReportResponse } from './pasrs.mapper';
import { PASRS_REPOSITORY } from './pasrs.tokens';
import type { IPasrsRepository } from './PasrsRepository.interface';
import { pickPlayerName } from '../../common/showdown/pickPlayerName';
import { readPasrsTeam } from './readPasrsTeam';
import { toFormsTable } from './toFormsTable';

@Injectable()
export class PasrsService {
	constructor(@Inject(PASRS_REPOSITORY) private readonly pasrsRepository: IPasrsRepository) {}

	/**
	 * The PASRS report over the team's imported Showdown games. A team without a stored paste gets
	 * the game statistics only (the sheet reads the six from the paste).
	 */
	async report(userId: string, { teamId }: PasrsReportQuery): Promise<PasrsReport> {
		const team = await this.pasrsRepository.findTeam(userId, teamId);
		if (!team) {
			throw new NotFoundError('Team not found', 'TEAM_NOT_FOUND');
		}
		const [games, showdownNames, six] = await Promise.all([
			this.pasrsRepository.findReplayGames(userId, teamId),
			this.pasrsRepository.findShowdownNames(userId),
			team.pasteText ? readPasrsTeam(team.pasteText) : Promise.resolve([]),
		]);
		const teamSpecies = await this.pasrsRepository.findSpecies(six.map((mon) => toId(mon.species)));

		const report = computePasrsReport(
			games.map(({ raw, opponentName }) => ({
				raw,
				playerName: pickPlayerName(raw, opponentName, showdownNames),
			})),
			six,
			toFormsTable(teamSpecies)
		);
		const shown = await this.pasrsRepository.findSpecies(collectMonNames(report).map(toId));
		return toPasrsReportResponse(
			teamId,
			report,
			new Map(shown.map((record) => [record.id, record.spriteId]))
		);
	}
}
