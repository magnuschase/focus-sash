import { describe, expect, it } from 'vitest';
import { createMailLimiter, MAX_PER_DAY, MAX_PER_HOUR } from './createMailLimiter';

const at = (hours: number) => new Date(Date.UTC(2026, 11, 7) + hours * 60 * 60 * 1000);
const times = (count: number) => Array.from({ length: count }, (_, index) => index);

describe('createMailLimiter', () => {
	it('stops after a few messages an hour and allows more later', () => {
		const limiter = createMailLimiter();

		expect(times(MAX_PER_HOUR).every(() => limiter.take('reset', 'ash@example.com', at(0)))).toBe(
			true
		);
		expect(limiter.take('reset', 'ash@example.com', at(0.9))).toBe(false);
		expect(limiter.take('reset', 'ash@example.com', at(1))).toBe(true);
	});

	it('stops for the day after MAX_PER_DAY', () => {
		const limiter = createMailLimiter();

		const sent = times(20).filter((hour) => limiter.take('reset', 'ash@example.com', at(hour)));

		expect(sent).toHaveLength(MAX_PER_DAY);
		expect(limiter.take('reset', 'ash@example.com', at(24))).toBe(true);
	});

	it('counts each kind and each inbox on its own, whatever the case or +tag', () => {
		const limiter = createMailLimiter();
		times(MAX_PER_HOUR).forEach(() => limiter.take('reset', 'ash@example.com', at(0)));

		expect(limiter.take('reset', 'Ash+vgc@example.com', at(0))).toBe(false);
		expect(limiter.take('confirm', 'ash@example.com', at(0))).toBe(true);
		expect(limiter.take('reset', 'misty@example.com', at(0))).toBe(true);
	});
});
