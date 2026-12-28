import {
	TEAM_FILE_KIND,
	TEAM_FILE_VERSION,
	type PlayerPlatform,
	type TeamFile,
} from '@focus-sash/contracts';
import { replayUrl } from '@focus-sash/integrations';
import type {
	IFileArchetypeRecord,
	IFileMatchRecord,
	IFilePlannedRecord,
	IFileTeamRecord,
	IFileTournamentRecord,
} from './TeamFilesRepository.interface';

/**
 * A team with everything noted about it, in the app's own file format. A planned opponent taken
 * from a match points at the match's `ref` (its id), when that match is in the file.
 */
export const toTeamFile = ({
	team,
	pasteText,
	aliases,
	archetypes,
	matches,
	tournaments,
	plannedOpponents,
	exportedAt,
}: {
	team: IFileTeamRecord;
	pasteText: string;
	aliases: Array<{ platform: PlayerPlatform; handle: string }>;
	archetypes: IFileArchetypeRecord[];
	matches: IFileMatchRecord[];
	tournaments: IFileTournamentRecord[];
	plannedOpponents: IFilePlannedRecord[];
	exportedAt: Date;
}): TeamFile => {
	const refs = new Set(matches.map((match) => match.id));
	return {
		kind: TEAM_FILE_KIND,
		version: TEAM_FILE_VERSION,
		exportedAt: exportedAt.toISOString(),
		team: { name: team.name, formatId: team.formatId, pasteUrl: team.pasteUrl, pasteText },
		aliases,
		archetypes,
		tournaments: tournaments.map((tournament) => ({
			...tournament,
			startsAt: tournament.startsAt.toISOString(),
			finishedAt: tournament.finishedAt?.toISOString() ?? null,
		})),
		matches: matches.map(({ id, bestOf, playedAt, games, sourceState, ...match }) => ({
			...match,
			ref: id,
			bestOf: bestOf === 3 ? 3 : 1,
			playedAt: playedAt.toISOString(),
			// Stored as the import read it from the site, with the results the file knows.
			sourceState: sourceState as TeamFile['matches'][number]['sourceState'],
			games: games.map(({ replay, playedAt: gamePlayedAt, reviewedAt, ...game }) => ({
				...game,
				playedAt: gamePlayedAt?.toISOString() ?? null,
				reviewedAt: reviewedAt?.toISOString() ?? null,
				replayUrl: replay ? replayUrl(replay) : null,
			})),
		})),
		plannedOpponents: plannedOpponents.map(({ sourceMatchId, ...planned }) => ({
			...planned,
			sourceMatchRef: sourceMatchId && refs.has(sourceMatchId) ? sourceMatchId : null,
		})),
	};
};
