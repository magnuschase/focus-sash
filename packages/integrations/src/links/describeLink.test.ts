import { describe, expect, it } from 'vitest';
import { describeLink } from './describeLink';

describe('describeLink', () => {
	it('names Showdown replays, and tells a game of a best-of-3', () => {
		expect(
			describeLink('https://replay.pokemonshowdown.com/gen9championsvgc2026regmcbo3-2715760937')
		).toEqual({ kind: 'showdown-replay', label: 'Showdown replay · Bo3' });
		expect(
			describeLink(
				'https://replay.pokemonshowdown.com/gen9championsvgc2026regmc-2716821852-l7vug3xb4sktrqbxgppaw9sqmbik9s5pw'
			)
		).toEqual({ kind: 'showdown-replay', label: 'Showdown replay' });
	});

	it('names videos with where they start', () => {
		expect(describeLink('https://www.youtube.com/watch?v=abc123&t=754s')).toEqual({
			kind: 'video',
			label: 'YouTube · from 12:34',
		});
		expect(describeLink('https://youtu.be/abc123?t=1h2m3s').label).toBe('YouTube · from 1:02:03');
		expect(describeLink('https://m.youtube.com/watch?v=abc123').label).toBe('YouTube');
		expect(describeLink('https://www.twitch.tv/videos/123')).toEqual({
			kind: 'video',
			label: 'Twitch',
		});
	});

	it('names any other link by its site', () => {
		expect(describeLink('https://www.limitlesstcg.com/tournaments/1')).toEqual({
			kind: 'web',
			label: 'limitlesstcg.com',
		});
		expect(describeLink('https://pokemonshowdown.com/').label).toBe('pokemonshowdown.com');
		expect(describeLink('not a link')).toEqual({ kind: 'web', label: 'not a link' });
	});
});
