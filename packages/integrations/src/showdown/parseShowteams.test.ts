import { describe, expect, it } from 'vitest';
import replay from './__fixtures__/replay.bo3-game2.json';
import { parseShowteams } from './parseShowteams';

describe('parseShowteams', () => {
	it("reads both sides' open team sheets out of a replay log", () => {
		const sheets = parseShowteams(replay.log);

		expect(sheets.p1?.map((set) => set.species)).toEqual([
			'Staraptor',
			'Indeedee',
			'Garchomp',
			'Glimmora',
			'Charizard',
			'Whimsicott',
		]);
		expect(sheets.p2?.[0]).toEqual({
			species: 'Salamence',
			item: 'Salamencite',
			ability: 'Intimidate',
			moves: ['HyperVoice', 'DracoMeteor', 'Flamethrower', 'Protect'],
			nature: 'Modest',
		});
	});

	it('takes the species over a nickname and leaves out sides without a sheet', () => {
		const sheets = parseShowteams(
			'|j|☆Red\n|showteam|p2|Birdie|Staraptor|ChoiceBand||BraveBird|Adamant||M|||50|\n|start'
		);

		expect(sheets).toEqual({
			p2: [
				{
					species: 'Staraptor',
					item: 'ChoiceBand',
					ability: null,
					moves: ['BraveBird'],
					nature: 'Adamant',
				},
			],
		});
	});
});
