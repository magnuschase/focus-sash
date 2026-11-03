import type { ITeamCandidate } from '@focus-sash/integrations';
import { describe, expect, it } from 'vitest';
import type { IImportedMatchRecord } from './MatchesRepository.interface';
import { teamFitOf } from './teamFitOf';

const FORMAT = 'gen9championsvgc2026regmc';
const SUN = ['charizard', 'venusaur', 'torkoal', 'farigiraf', 'incineroar', 'sneasler'];
const RAIN = ['pelipper', 'basculegion', 'archaludon', 'sneasler', 'kingambit', 'amoonguss'];

const team = (id: string, speciesIds: string[]): ITeamCandidate => ({
	id,
	formatId: FORMAT,
	speciesIds,
	isActive: false,
	archived: false,
	updatedAt: new Date('2026-11-01'),
});
const TEAMS = [team('sun', SUN), team('rain', RAIN)];

/** Red played `six` against Blue in a match filed under `teamId`. */
const match = (teamId: string, six: string[], filedByUser = false): IImportedMatchRecord => ({
	matchId: 'match',
	teamId,
	filedByUser,
	formatId: FORMAT,
	opponentName: 'Blue',
	raw: { p1: 'Red', p2: 'Blue', team1: six, team2: RAIN },
});
const fit = (record: IImportedMatchRecord) =>
	teamFitOf(record, TEAMS, (speciesId) => speciesId, ['Red']);

describe('teamFitOf', () => {
	it("fits the team it is filed under when team preview shows that team's six", () => {
		expect(fit(match('sun', [...SUN].reverse()))).toEqual({
			fit: 'TEAM',
			teamId: 'sun',
			six: [...SUN].reverse(),
		});
	});

	it("names the other team whose six it is, or none when it is no team's", () => {
		expect(fit(match('sun', RAIN))).toMatchObject({ fit: 'OTHER_TEAM', teamId: 'rain' });
		expect(fit(match('sun', [...SUN.slice(0, 5), 'kingambit']))).toMatchObject({
			fit: 'NONE',
			teamId: null,
		});
	});

	it('fits its team whatever its six once the user filed it there', () => {
		const earlierVersion = [...SUN.slice(0, 5), 'kingambit'];
		expect(fit(match('sun', earlierVersion, true))).toEqual({
			fit: 'TEAM',
			teamId: 'sun',
			six: earlierVersion,
		});
		expect(fit(match('sun', RAIN, true))).toMatchObject({ fit: 'TEAM', teamId: 'sun' });
	});
});
