import type { VsRecorderExport } from '@focus-sash/contracts';
import { parsePokepasteId, replayUrl } from '@focus-sash/integrations';
import type {
	IExportGameRecord,
	IExportPlanRecord,
	IExportTeamRecord,
} from './VsRecorderRepository.interface';

/** A date as VS Recorder writes it: UTC without an offset. */
const toLocalDateTime = (date: Date) => date.toISOString().replace(/Z$/, '');

/** "VGC 2026 Regulation M-C" from the format's name and regulation; null without either. */
const toRegulation = ({ formatName, regulation }: IExportTeamRecord) => {
	const year = /VGC (\d{4})/.exec(formatName)?.[1];
	return year && regulation ? `VGC ${year} Regulation ${regulation}` : null;
};

/** A pokepast.es link as VS Recorder accepts it: `https://pokepast.es/<id>`. */
const toPasteLink = (pasteUrl: string | null) => {
	const id = pasteUrl ? parsePokepasteId(pasteUrl) : null;
	return id ? `https://pokepast.es/${id}` : null;
};

const toResult = (result: IExportGameRecord['result']) => {
	if (result === 'WIN') {
		return 'win';
	}
	return result === 'LOSS' ? 'loss' : null;
};

const joinNotes = (...notes: string[]) =>
	notes
		.map((note) => note.trim())
		.filter(Boolean)
		.join('\n\n');

/** A plan's links as lines of its notes, which are all a composition has. */
const linkLines = (links: Array<{ url: string; note: string }>) =>
	links.map(({ url, note }) => (note ? `- ${url} (${note})` : `- ${url}`)).join('\n');

/**
 * A team in VS Recorder's export format. Its replays carry their battle logs; Bo3 sets become its
 * matches (notes and tags), while a Bo1's notes go to its replay. Matches without replays (noted by
 * hand, from Limitless) and planned opponents without a pokepaste link have no place in it.
 */
export const toVsRecorderExport = ({
	team,
	showdownNames,
	games,
	tags,
	plans,
	exportedAt,
}: {
	team: IExportTeamRecord;
	showdownNames: string[];
	games: IExportGameRecord[];
	tags: Map<string, string[]>;
	plans: IExportPlanRecord[];
	exportedAt: Date;
}): VsRecorderExport => {
	const urlOf = (game: IExportGameRecord) =>
		replayUrl({ id: game.replayId, password: game.replayPassword });
	const sets = [...new Set(games.filter((game) => game.bestOf === 3).map((game) => game.matchId))];
	return {
		version: '1.0',
		exportedAt: toLocalDateTime(exportedAt),
		options: {
			includeReplays: true,
			includeReplayNotes: true,
			includeMatchNotes: true,
			includeOpponentPlans: true,
			includeTeamMembers: false,
		},
		team: {
			name: team.name,
			pokepaste: toPasteLink(team.pasteUrl),
			regulation: toRegulation(team),
			showdownUsernames: showdownNames,
			teamMembers: [],
		},
		replays: games.map((game) => ({
			url: urlOf(game),
			battleLog: game.log,
			opponent: game.opponentName,
			result: toResult(game.result),
			gameNumber: game.gameNumber,
			date: toLocalDateTime(game.playedAt),
			notes: game.bestOf === 3 ? game.notes : joinNotes(game.notes, game.matchNotes),
		})),
		matches: sets.map((matchId) => {
			const setGames = games
				.filter((game) => game.matchId === matchId)
				.sort((a, b) => a.gameNumber - b.gameNumber);
			return {
				opponent: setGames[0]?.opponentName ?? null,
				notes: setGames[0]?.matchNotes ?? '',
				tags: tags.get(matchId) ?? [],
				replayUrls: setGames.map(urlOf),
			};
		}),
		opponentPlans: plans.map((plan) => ({
			pokepaste: plan.pasteUrl,
			// VS Recorder names a plan by its paste: the name goes first in the notes.
			notes: joinNotes(plan.name, plan.notes),
			compositions: plan.plans.map(({ leads, back, notes, links }) => ({
				lead1: leads[0] ?? '',
				lead2: leads[1] ?? '',
				back1: back[0] ?? '',
				back2: back[1] ?? '',
				notes: joinNotes(notes, linkLines(links)),
			})),
		})),
	};
};
