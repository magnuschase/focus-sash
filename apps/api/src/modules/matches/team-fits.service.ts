import { Inject, Injectable } from '@nestjs/common';
import { TEAM_FIT, type TeamFit } from '@focus-sash/contracts';
import { MATCHES_REPOSITORY } from './matches.tokens';
import type { IMatchesRepository } from './MatchesRepository.interface';
import { teamFitOf, type ITeamFit } from './teamFitOf';

export type TeamFits = Map<string, ITeamFit & { filedUnder: string }>;

/** Ids of the matches with one of the given fits. */
export const withFit = (fits: Map<string, ITeamFit>, fit: TeamFit[]) =>
	[...fits].filter(([, entry]) => fit.includes(entry.fit)).map(([matchId]) => matchId);

/** Fits of the matches outside the team they are filed under. */
export const OUTSIDE_FITS: TeamFit[] = [TEAM_FIT.OtherTeam, TEAM_FIT.None];

/**
 * How imported matches fit the user's teams, by their six in team preview. Shared by the match
 * lists and the team statistics, which both leave out the matches outside their team.
 */
@Injectable()
export class TeamFitsService {
	constructor(@Inject(MATCHES_REPOSITORY) private readonly matchesRepository: IMatchesRepository) {}

	/** Every imported match of the user's (of one team when given), with the team it is under. */
	async fits(userId: string, teamId?: string): Promise<TeamFits> {
		const [imported, teams, baseSpecies, showdownNames] = await Promise.all([
			this.matchesRepository.findImportedMatches(userId, teamId),
			this.matchesRepository.findTeamCandidates(userId),
			this.matchesRepository.findBaseSpecies(),
			this.matchesRepository.findShowdownNames(userId),
		]);
		const baseOf = (speciesId: string) => baseSpecies.get(speciesId) ?? speciesId;
		return new Map(
			imported.map((match): [string, ITeamFit & { filedUnder: string }] => [
				match.matchId,
				{ ...teamFitOf(match, teams, baseOf, showdownNames), filedUnder: match.teamId },
			])
		);
	}

	/**
	 * The team's imported matches whose six is another team's or no team's, and that the user did
	 * not keep there: the team's games and statistics leave them out.
	 */
	async outsideMatchIds(userId: string, teamId: string) {
		return withFit(await this.fits(userId, teamId), OUTSIDE_FITS);
	}
}
