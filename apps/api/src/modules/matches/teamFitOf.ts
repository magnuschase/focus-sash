import type { TeamFit } from '@focus-sash/contracts';
import {
	findTeamForSix,
	type BaseSpeciesLookup,
	type ITeamCandidate,
} from '@focus-sash/integrations';
import { pickPlayerName } from '../../common/showdown/pickPlayerName';
import type { IImportedMatchRecord } from './MatchesRepository.interface';

export interface ITeamFit {
	fit: TeamFit;
	/** The team the six belongs to; null when none does. */
	teamId: string | null;
	/** The user's six as team preview shows it. */
	six: string[];
}

/**
 * Which of the user's teams an imported match's six, as team preview shows it, belongs to. A match
 * the user filed under its team themselves fits that team.
 */
export const teamFitOf = (
	match: IImportedMatchRecord,
	teams: ITeamCandidate[],
	baseOf: BaseSpeciesLookup,
	showdownNames: string[]
): ITeamFit => {
	const { raw } = match;
	const player = pickPlayerName(raw, match.opponentName, showdownNames);
	let six: string[] = [];
	if (player !== null) {
		six = player === raw.p1 ? raw.team1 : raw.team2;
	}
	// The user's own call beats team preview.
	if (match.filedByUser) {
		return { fit: 'TEAM', teamId: match.teamId, six };
	}
	const teamId = player === null ? null : findTeamForSix(six, match.formatId, teams, baseOf);
	if (!teamId) {
		return { fit: 'NONE', teamId: null, six };
	}
	return { fit: teamId === match.teamId ? 'TEAM' : 'OTHER_TEAM', teamId, six };
};
