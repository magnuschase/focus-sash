import { describe, expect, it } from 'vitest';
import { parseTeambuilderTables } from './parseTeambuilderTables';

const tables = {
	gen9: { items: ['choiceband'] },
	champions: {
		items: [
			['header', 'Popular items'],
			'focussash',
			'leftovers',
			['header', 'Items'],
			'kingsrock',
		],
		learnsets: { incineroar: { fakeout: '9a' } },
	},
	note: 'King\'s Rock \\ back"slash',
};
// How Showdown's build writes the file: the JSON inside a single-quoted string.
const file = `// DO NOT EDIT - automatically built with build-tools/build-indexes\n\nexports.BattleTeambuilderTable = JSON.parse('${JSON.stringify(tables).replace(/\\/g, '\\\\').replace(/'/g, "\\'")}');\n\n`;

describe('parseTeambuilderTables', () => {
	it("reads the Champions item list out of the file's JSON string", () => {
		expect(parseTeambuilderTables(file).champions.items).toEqual([
			['header', 'Popular items'],
			'focussash',
			'leftovers',
			['header', 'Items'],
			'kingsrock',
		]);
	});

	it('refuses a file of another shape', () => {
		expect(() => parseTeambuilderTables('exports.BattleTeambuilderTable = {};')).toThrow(
			'Unexpected format'
		);
	});
});
