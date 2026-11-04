import { describe, expect, it } from 'vitest';
import { confidenceOf } from './confidenceOf';

const SIX = ['incineroar', 'sneasler', 'kingambit', 'amoonguss', 'basculegion', 'gholdengo'];
const BASE: Record<string, string> = { urshifurapidstrike: 'urshifu' };
const baseOf = (speciesId: string) => BASE[speciesId] ?? speciesId;

describe('confidenceOf', () => {
	it('confirms a match against the same six, in any order', () => {
		expect(confidenceOf(SIX, [...SIX].reverse(), baseOf)).toEqual({
			confidence: 'CONFIRMED',
			shared: 6,
		});
	});

	it('counts a form as its Pokémon, as team preview hides some forms', () => {
		const planned = [...SIX.slice(0, 5), 'urshifurapidstrike'];
		expect(confidenceOf(planned, [...SIX.slice(0, 5), 'urshifu'], baseOf)?.confidence).toBe(
			'CONFIRMED'
		);
	});

	it('calls a match with four or five of the six in common possible', () => {
		const played = [...SIX.slice(0, 4), 'garchomp', 'pelipper'];
		expect(confidenceOf(SIX, played, baseOf)).toEqual({ confidence: 'POSSIBLE', shared: 4 });
		expect(confidenceOf(SIX, [...SIX.slice(0, 5), 'garchomp'], baseOf)?.shared).toBe(5);
	});

	it('cannot confirm a team known in part, but finds it among the possible ones', () => {
		expect(confidenceOf(SIX.slice(0, 4), SIX, baseOf)).toEqual({
			confidence: 'POSSIBLE',
			shared: 4,
		});
		expect(confidenceOf(SIX, SIX.slice(0, 5), baseOf)?.confidence).toBe('POSSIBLE');
	});

	it('leaves out matches with fewer than four in common, or without their six', () => {
		expect(confidenceOf(SIX, [...SIX.slice(0, 3), 'a', 'b', 'c'], baseOf)).toBeNull();
		expect(confidenceOf(SIX, [], baseOf)).toBeNull();
	});
});
