import { describe, expect, it } from 'vitest';
import { suggestArchetypes } from './suggestArchetypes';

const repeat = (times: number, team: string[]) => Array.from({ length: times }, () => team);

const SUN = ['charizard', 'torkoal', 'venusaur', 'incineroar', 'farigiraf', 'sneasler'];
const RAIN = ['pelipper', 'archaludon', 'basculegion', 'kingambit', 'amoonguss', 'gholdengo'];
const MIXED = ['garchomp', 'whimsicott', 'incineroar', 'rillaboom', 'dragonite', 'ursaluna'];
const notTagged = () => false;

describe('suggestArchetypes', () => {
	it('suggests the pairs met together most, with their usual partners', () => {
		const teams = [...repeat(6, SUN), ...repeat(4, RAIN), MIXED];
		const [sun, rain, ...rest] = suggestArchetypes(teams, notTagged);
		expect(sun).toEqual({
			core: ['charizard', 'farigiraf'],
			partners: ['incineroar', 'sneasler', 'torkoal', 'venusaur'],
			teams: 6,
		});
		// Incineroar comes with other teams too: the pair is told by Pokémon only Sun brings. The other
		// pairs of the same six are the same kind of team: one suggestion each.
		expect(rain?.core).toEqual(['amoonguss', 'archaludon']);
		expect(rest).toEqual([]);
	});

	it('leaves out pairs met too rarely and pairs the archetypes tag already', () => {
		expect(suggestArchetypes([...repeat(2, SUN), MIXED], notTagged)).toEqual([]);
		const tagsSun = (team: string[]) => team.includes('torkoal');
		expect(
			suggestArchetypes([...repeat(6, SUN), ...repeat(4, RAIN)], tagsSun).map(
				(suggestion) => suggestion.core
			)
		).toEqual([['amoonguss', 'archaludon']]);
	});
});
