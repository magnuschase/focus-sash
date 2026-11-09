import { LimitlessStandingSchema, type ILimitlessRound } from '@focus-sash/integrations';
import { describe, expect, it } from 'vitest';
import { toRoundMatch } from './toRoundMatch';
import type { ITournamentEntryRecord } from './TournamentEntryRecord.interface';

const entry: ITournamentEntryRecord = {
	userId: 'ash',
	tournamentId: 't1',
	source: 'LIMITLESS',
	externalId: 'aaaaaaaaaaaaaaaaaaaaaaaa',
	name: 'Sunday Cup',
	formatId: 'gen9championsvgc2026regmc',
	startsAt: new Date('2026-11-02T02:00:00.000Z'),
	finishedAt: null,
	teamId: 'team',
	player: 'ash',
	followed: false,
};
const round: ILimitlessRound = {
	key: '7:T8-3',
	round: 7,
	phase: 2,
	label: 'Top 8',
	bestOf: 3,
	opponent: 'misty',
	result: 'WIN',
	games: ['WIN', 'LOSS', 'WIN'],
};
const misty = LimitlessStandingSchema.parse({
	player: 'misty',
	name: ' Misty W ',
	decklist: [
		{
			id: 'rotom-wash',
			name: 'Rotom-Wash',
			item: 'Sitrus Berry',
			attacks: ['Hydro Pump', 'Protect'],
		},
		{ id: 'indeedee-f', name: 'Indeedee ♀', ability: 'Psychic Surge', nature: 'Bold' },
		{ id: 'missingno', name: 'MissingNo.' },
		{ id: 'rotom-wash', name: 'Rotom-Wash' },
	],
});

describe('toRoundMatch', () => {
	it('labels the round with its tournament and keeps the opponent team the dex knows, each once', () => {
		const match = toRoundMatch(entry, round, 7, misty, new Set(['rotomwash', 'indeedeef']));
		expect(match).toMatchObject({
			roundKey: '7:T8-3',
			roundLabel: 'Sunday Cup · Top 8',
			opponentName: 'Misty W',
			bestOf: 3,
			result: 'WIN',
			games: ['WIN', 'LOSS', 'WIN'],
			playedAt: new Date('2026-11-02T02:07:00.000Z'),
		});
		expect(match.opponentTeam).toEqual([
			{
				speciesId: 'rotomwash',
				item: 'Sitrus Berry',
				ability: null,
				nature: null,
				moves: ['Hydro Pump', 'Protect'],
			},
			{ speciesId: 'indeedeef', item: null, ability: 'Psychic Surge', nature: 'Bold', moves: [] },
		]);
	});

	it('names an opponent without standings by their username, without a team', () => {
		const match = toRoundMatch(entry, { ...round, opponent: 'brock' }, 0, undefined, new Set());
		expect([match.opponentName, match.opponentTeam, match.playedAt]).toEqual([
			'brock',
			[],
			entry.startsAt,
		]);
	});
});
