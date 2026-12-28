/**
 * Saves the API's answers the video's pages ask for in `public/demo/api.json`, which stays out of git.
 *
 * Point it at an API that runs on the cleaned copy of an account (`data/clean.sql`), never at a real one:
 *
 *   API=http://localhost:4100 COOKIE='better-auth.session_token=…' pnpm --filter @focus-sash/video capture
 *
 * It refuses to save anything the cleaning should have removed.
 */
import { mkdir, writeFile } from 'node:fs/promises';
import path from 'node:path';

const { API = 'http://localhost:4100', COOKIE = '' } = process.env;
const TARGET = path.resolve(import.meta.dirname, '../public/demo/api.json');

/** What no cleaned answer holds: real addresses, replay ids and paste links. */
const FORBIDDEN = [
	/[\w.+-]+@(?!focus-sash\.test)[\w-]+\.\w+/,
	/replay\.pokemonshowdown\.com\/(?!demo-)/,
	/pokepast\.es\//,
	/limitlesstcg\.com|pokedata\.ovh|youtube\.com|youtu\.be|patreon\.com|reddit\.com/,
];

const get = async (url) => {
	const response = await fetch(`${API}/api/v1${url}`, { headers: { cookie: COOKIE } });
	if (!response.ok) {
		throw new Error(`${url}: HTTP ${response.status}`);
	}
	return response.json();
};

const teams = await get('/teams?page=1&pageSize=1');
const team = teams.items[0];
const inTeam = `teamId=${team.id}`;
const planned = await get(`/planned-opponents?${inTeam}&page=1&pageSize=100`);
const tournamentMatches = await get(`/matches?${inTeam}&source=LIMITLESS&page=1&pageSize=50`);
// Lists leave out the notes, so each match is read on its own.
const details = await Promise.all(tournamentMatches.items.map(({ id }) => get(`/matches/${id}`)));
const noted = details.find((match) => match.games.every((game) => game.notes));
if (!noted) {
	throw new Error('No tournament match has notes on every game: note one for the notebook scene.');
}

const urls = [
	'/me',
	'/me/aliases',
	'/health',
	'/formats',
	'/teams?page=1&pageSize=1',
	'/teams?page=1&pageSize=50',
	'/teams?includeArchived=true&page=1&pageSize=50',
	`/teams/${team.id}`,
	`/analytics/overview?${inTeam}`,
	`/analytics/usage?${inTeam}`,
	`/analytics/matchups?${inTeam}`,
	`/analytics/archetypes?${inTeam}`,
	`/analytics/archetype-matrix?formatId=${team.formatId}`,
	`/matches?${inTeam}&fit=OTHER_TEAM&fit=NONE&page=1&pageSize=1`,
	`/matches?${inTeam}&page=1&pageSize=10`,
	`/matches?${inTeam}&page=1&pageSize=8`,
	`/games?${inTeam}&page=1&pageSize=20`,
	`/matches/${noted.id}`,
	`/matches/${noted.id}/revisions`,
	`/planned-opponents?${inTeam}&page=1&pageSize=100`,
	'/tournaments?page=1&pageSize=10',
	`/archetypes?formatId=${team.formatId}&page=1&pageSize=100`,
	'/archetypes?page=1&pageSize=100',
	...new Set(noted.opponentSix.map((mon) => `/species/${mon.speciesId}`)),
	// What the notebook's pickers list before anything is typed.
	'/species?page=1&pageSize=20',
	'/moves?page=1&pageSize=20',
	'/items?champions=true&page=1&pageSize=20',
	'/items?megaStone=true&page=1&pageSize=100',
	...(process.env.MORE?.split(' ').filter(Boolean) ?? []),
];

const answers = Object.fromEntries(
	await Promise.all(urls.map(async (url) => [url, await get(url)]))
);
const text = JSON.stringify({ teamId: team.id, matchId: noted.id, answers }, null, '\t');
const leak = FORBIDDEN.map((pattern) => pattern.exec(text)?.[0]).find(Boolean);
if (leak) {
	throw new Error(`Not saved: the answers still hold "${leak}".`);
}
await mkdir(path.dirname(TARGET), { recursive: true });
await writeFile(TARGET, text);
process.stdout.write(
	`Saved ${urls.length} answers (${planned.total} planned teams, ${Math.round(text.length / 1024)} KB)\n`
);
