import type { IMatchSnapshot } from '@focus-sash/db';
import { describe, expect, it } from 'vitest';
import { describeRevisionChanges } from './describeRevisionChanges';

const pick = (side: string, pickOrder: number, speciesId: string, megaEvolved = false) => ({
	side,
	pickOrder,
	speciesId,
	megaEvolved,
	megaTurn: null,
});

const member = (slot: number, speciesId: string) => ({
	slot,
	speciesId,
	item: null,
	ability: null,
	nature: null,
	moves: [] as string[],
});
const game = (gameNumber: number) => ({
	gameNumber,
	result: 'WIN',
	replayId: null,
	playedAt: null,
	notes: '',
	picks: [pick('SELF', 1, 'charizard', true), pick('OPPONENT', 1, 'sneasler')],
});

const snapshot = (): IMatchSnapshot => ({
	match: {
		teamId: 'team',
		formatId: 'gen9championsvgc2026regmc',
		source: 'CHAMPIONS_MANUAL',
		opponentName: 'Blue',
		roundLabel: 'Swiss R3',
		bestOf: 3,
		result: 'WIN',
		playedAt: '2026-11-01T14:00:00.000Z',
		notes: '',
	},
	opponentTeam: [member(1, 'sneasler'), member(2, 'incineroar')],
	games: [game(1), game(2)],
});
const nameOf = (speciesId: string) => speciesId.charAt(0).toUpperCase() + speciesId.slice(1);

describe('describeRevisionChanges', () => {
	it('says when Stat Points change, and not for revisions from before they were noted', () => {
		const after = snapshot();
		after.opponentTeam = [{ ...member(1, 'sneasler'), evs: { hp: 32 } }, member(2, 'incineroar')];

		expect(describeRevisionChanges(snapshot(), after, nameOf)).toEqual(['Sneasler: Stat Points']);
	});

	it('says when a game’s video is added, changed or removed', () => {
		const withVideos = (first?: string, second?: string) => {
			const next = snapshot();
			next.games = [
				{ ...game(1), ...(first ? { videoUrl: first } : {}) },
				{ ...game(2), ...(second ? { videoUrl: second } : {}) },
			];
			return next;
		};
		const before = withVideos(undefined, 'https://youtu.be/a');

		expect(
			describeRevisionChanges(
				before,
				withVideos('https://youtu.be/b', 'https://youtu.be/c'),
				nameOf
			)
		).toEqual(['Game 1: video added', 'Game 2: video changed']);
		expect(describeRevisionChanges(before, withVideos(), nameOf)).toEqual([
			'Game 2: video removed',
		]);
	});

	it('says nothing for the first revision or one without visible changes', () => {
		expect(describeRevisionChanges(null, snapshot(), nameOf)).toEqual([]);
		expect(describeRevisionChanges(snapshot(), snapshot(), nameOf)).toEqual([]);
	});

	it('names what changed in the match, the opponent team and each game', () => {
		const after = snapshot();
		after.match = {
			...after.match,
			opponentName: 'Red',
			roundLabel: null,
			notes: 'TR in the back',
		};
		after.opponentTeam = [
			{ ...member(1, 'sneasler'), item: 'White Herb', moves: ['Fake Out'] },
			member(2, 'rillaboom'),
			member(3, 'amoonguss'),
		];
		after.games = [
			{
				...game(1),
				result: 'LOSS',
				notes: 'misplayed',
				picks: [pick('SELF', 1, 'charizard'), pick('OPPONENT', 1, 'sneasler')],
			},
		];

		expect(describeRevisionChanges(snapshot(), after, nameOf)).toEqual([
			'Opponent: Blue → Red',
			'Title removed',
			'Match notes changed',
			'Sneasler: item White Herb, moves',
			'Opponent team: Incineroar → Rillaboom',
			'Opponent team: Amoonguss added',
			'Game 1: won → lost',
			'Game 1: your picks changed',
			'Game 1: notes changed',
			'Game 2 removed',
		]);
	});
});
