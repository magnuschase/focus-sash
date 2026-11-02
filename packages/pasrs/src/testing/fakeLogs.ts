/** Builders for small, synthetic Showdown replay JSON / paste JSON used by the tests. */
import type { FetchImpl } from '../lib';

export interface FakeReplayJson {
	log: string;
	format: string;
	uploadtime: number;
}

export interface FakeSpec {
	p1: string;
	p2: string;
	team1: string[];
	team2: string[];
	/** Switched in at turn 1 (leads), in order. */
	leads1: [string, string];
	leads2: [string, string];
	/** Switched in later, in order. */
	back1?: string[];
	back2?: string[];
	winner: 1 | 2;
	/** [nickname, move] pairs used by p1 / p2, one entry per use. */
	moves1?: [string, string][];
	moves2?: [string, string][];
	format?: string;
	/** Number of "has agreed to open team sheets" lines (default 2 = OTS). */
	otsAgreements?: number;
	rated?: boolean;
	/** Bo3 progress banner for game N (adds the |uhtml|bestof| line). */
	bestOfGame?: number;
	/** Adds |raw| rating lines (p1 start/end, p2 start/end). */
	elo?: [number, number, number, number];
}

const mon = (n: string) => `${n}, L50`;

export function fakeReplay(s: FakeSpec): FakeReplayJson {
	const L: string[] = [];
	L.push(`|player|p1|${s.p1}|1|`, `|player|p2|${s.p2}|2|`);
	for (const t of s.team1) L.push(`|poke|p1|${mon(t)}|`);
	for (const t of s.team2) L.push(`|poke|p2|${mon(t)}|`);
	if (s.rated) L.push('|rated|');
	for (let i = 0; i < (s.otsAgreements ?? 2); i++) {
		L.push(`|-message|${i === 0 ? s.p1 : s.p2} has agreed to open team sheets.`);
	}
	if (s.bestOfGame) L.push(`|uhtml|bestof|<h2><strong>Game ${s.bestOfGame}</strong> of 3</h2>`);
	L.push('|start');
	L.push(`|switch|p1a: ${s.leads1[0]}|${mon(s.leads1[0])}|100/100`);
	L.push(`|switch|p1b: ${s.leads1[1]}|${mon(s.leads1[1])}|100/100`);
	L.push(`|switch|p2a: ${s.leads2[0]}|${mon(s.leads2[0])}|100/100`);
	L.push(`|switch|p2b: ${s.leads2[1]}|${mon(s.leads2[1])}|100/100`);
	L.push('|turn|1');
	for (const [nick, move] of s.moves1 ?? []) L.push(`|move|p1a: ${nick}|${move}|p2a: x`);
	for (const [nick, move] of s.moves2 ?? []) L.push(`|move|p2a: ${nick}|${move}|p1a: x`);
	for (const b of s.back1 ?? []) L.push(`|switch|p1a: ${b}|${mon(b)}|100/100`);
	for (const b of s.back2 ?? []) L.push(`|switch|p2a: ${b}|${mon(b)}|100/100`);
	L.push(`|win|${s.winner === 1 ? s.p1 : s.p2}`);
	if (s.elo) {
		const [a0, a1, b0, b1] = s.elo;
		L.push(`|raw|${s.p1}'s rating: ${a0} &rarr; <strong>${a1}</strong><br />(change)`);
		L.push(`|raw|${s.p2}'s rating: ${b0} &rarr; <strong>${b1}</strong><br />(change)`);
	}
	return { log: L.join('\n'), format: s.format ?? 'gen9vgc2025regg', uploadtime: 1_700_000_000 };
}

/** Pokepaste JSON for the given species; moves are filled in per mon. */
export function fakePaste(mons: { species: string; moves: string[] }[]) {
	const NL = '\r\n';
	const paste = mons
		.map((m) =>
			[
				`${m.species} @ Sitrus Berry`,
				'Ability: Pressure',
				'Level: 50',
				...m.moves.map((mv) => `- ${mv}`),
			].join(NL)
		)
		.join(NL + NL);
	return { author: 't', notes: '', title: 't', paste };
}

/** A `fetchImpl` over an in-memory map of URL -> JSON; unknown URLs reject like an HTTP 404. */
export function mapFetch(routes: Record<string, unknown>, calls?: string[]): FetchImpl {
	return async (url) => {
		calls?.push(url);
		if (!(url in routes)) throw new Error('HTTP 404');
		return { json: async () => routes[url] };
	};
}
