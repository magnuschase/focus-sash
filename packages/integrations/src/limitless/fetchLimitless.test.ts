import { describe, expect, it, vi } from 'vitest';
import details from './__fixtures__/details.json';
import standings from './__fixtures__/standings.json';
import type { FetchLike } from '../http/fetchJson';
import { fetchLimitlessDetails } from './fetchLimitlessDetails';
import { fetchLimitlessStandings } from './fetchLimitlessStandings';
import { fetchLimitlessTournaments } from './fetchLimitlessTournaments';
import { limitlessSpeciesId } from './limitlessSpeciesId';

const respond = (body: unknown) =>
	vi.fn<FetchLike>(() => Promise.resolve(new Response(JSON.stringify(body), { status: 200 })));

describe('Limitless client', () => {
	it("lists VGC tournaments of a format, and reads a tournament's phases", async () => {
		const list = respond([{ ...details, organizerId: 1 }]);
		const found = await fetchLimitlessTournaments(
			{ format: 'M-C', limit: 20, page: 2 },
			{ fetchImpl: list }
		);
		expect(list.mock.calls[0]?.[0]).toBe(
			'https://play.limitlesstcg.com/api/tournaments?game=VGC&format=M-C&limit=20&page=2'
		);
		expect(found[0]).toMatchObject({ id: details.id, format: 'M-C', players: 43 });

		const read = await fetchLimitlessDetails(details.id, { fetchImpl: respond(details) });
		expect(read.phases.map((phase) => [phase.type, phase.rounds, phase.mode])).toEqual([
			['SWISS', 6, 'BO3'],
			['SINGLE_BRACKET', 1, 'BO3'],
		]);
	});

	it('reads team sheets from the standings, and a player without one', async () => {
		const read = await fetchLimitlessStandings(details.id, {
			fetchImpl: respond([...standings, { player: 'late', name: 'Late', decklist: {} }]),
		});
		const player = read.find((standing) => standing.player === 'player1');
		expect(player?.decklist?.map((member) => limitlessSpeciesId(member.id))).toHaveLength(6);
		const [first] = player?.decklist ?? [];
		expect([typeof first?.item, first?.attacks?.length]).toEqual(['string', 4]);
		expect(read.at(-1)).toMatchObject({ player: 'late', decklist: null, placing: null });
		expect(limitlessSpeciesId('indeedee-f')).toBe('indeedeef');
	});
});
