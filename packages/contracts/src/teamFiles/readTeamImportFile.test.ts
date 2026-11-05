import { describe, expect, it } from 'vitest';
import { readTeamImportFile } from './readTeamImportFile';

const vsRecorder = { version: '1.0', team: { name: 'Sand', pokepaste: null }, replays: [] };

describe('readTeamImportFile', () => {
	it('tells a VS Recorder export from something else', () => {
		expect(readTeamImportFile(JSON.stringify(vsRecorder))).toMatchObject({
			kind: 'vsRecorder',
			data: { team: { name: 'Sand' }, matches: [] },
		});
		expect(readTeamImportFile('{"hello":1}')).toMatchObject({ kind: 'invalid' });
		expect(readTeamImportFile('not json')).toEqual({
			kind: 'invalid',
			reason: 'This is not JSON.',
		});
		expect(readTeamImportFile('  ')).toBeNull();
	});

	it('checks a Focus Sash team file as such', () => {
		expect(readTeamImportFile(JSON.stringify({ kind: 'focus-sash.team', version: 9 }))).toEqual({
			kind: 'invalid',
			reason: 'This team file is damaged or from a newer version.',
		});
	});
});
