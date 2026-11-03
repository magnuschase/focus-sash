import { describe, expect, it } from 'vitest';
import { findTeamForSix } from './findTeamForSix';
import type { ITeamCandidate } from './TeamCandidate.interface';

const FORMAT = 'gen9championsvgc2026regmc';
const BASES: Record<string, string> = {
	urshifurapidstrike: 'urshifu',
	indeedeef: 'indeedee',
	charizardmegay: 'charizard',
};
const baseOf = (id: string) => BASES[id] ?? id;
const SIX = ['Urshifu-*', 'Indeedee-F', 'Charizard', 'Garchomp', 'Whimsicott', 'Glimmora'];
const team = (id: string, speciesIds: string[], values: Partial<ITeamCandidate> = {}) => ({
	id,
	formatId: FORMAT,
	speciesIds,
	isActive: false,
	archived: false,
	updatedAt: new Date('2026-11-01T00:00:00Z'),
	...values,
});
const MATCHING = [
	'urshifurapidstrike',
	'indeedeef',
	'charizard',
	'garchomp',
	'whimsicott',
	'glimmora',
];

describe('findTeamForSix', () => {
	it('finds the team whose six matches team preview, formes and order aside', () => {
		const teams = [
			team('other', [
				'urshifurapidstrike',
				'indeedeef',
				'charizard',
				'garchomp',
				'whimsicott',
				'kingambit',
			]),
			team('mine', [...MATCHING].reverse()),
		];

		expect(findTeamForSix(SIX, FORMAT, teams, baseOf)).toBe('mine');
	});

	it('prefers a team in use, then the active one, then the newest', () => {
		const teams = [
			team('archived', MATCHING, { archived: true, updatedAt: new Date('2026-11-03T00:00:00Z') }),
			team('older', MATCHING),
			team('newer', MATCHING, { updatedAt: new Date('2026-11-02T00:00:00Z') }),
		];

		expect(findTeamForSix(SIX, FORMAT, teams, baseOf)).toBe('newer');
		expect(
			findTeamForSix(SIX, FORMAT, [...teams, team('active', MATCHING, { isActive: true })], baseOf)
		).toBe('active');
	});

	it('finds nothing in another format or without team preview', () => {
		const teams = [team('mine', MATCHING, { formatId: 'gen9championsvgc2026regma' })];

		expect(findTeamForSix(SIX, FORMAT, teams, baseOf)).toBeNull();
		expect(findTeamForSix([], FORMAT, [team('mine', MATCHING)], baseOf)).toBeNull();
	});
});
