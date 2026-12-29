import { describe, expect, it } from 'vitest';
import { regulationInName } from './regulationInName';

const REGULATIONS = ['M-D', 'M-C', 'M-B'];

describe('regulationInName', () => {
	it.each([
		['GLORY OF CHAMPIONS #4 - REGULATION M-D', 'M-D'],
		['Late Night Practice (M-D)', 'M-D'],
		['Meteor Mash-Up #12 - TOP 4 GRAPHIC REG MD', 'M-D'],
		['MD-TOUR 3', 'M-D'],
		['Series|Champions-MC|#76', 'M-C'],
		['cup reg m-b', 'M-B'],
	])('reads it from "%s"', (name, regulation) => {
		expect(regulationInName(name, REGULATIONS)).toBe(regulation);
	});

	it.each([
		'Champions Collective #23',
		'McDonald Cup',
		'Team-Doubles',
		'M-C and M-D Showdown',
		'M-Z',
	])('finds none in "%s"', (name) => {
		expect(regulationInName(name, REGULATIONS)).toBeNull();
	});
});
