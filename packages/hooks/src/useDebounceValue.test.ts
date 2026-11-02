// @vitest-environment jsdom
import { act, renderHook } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { useDebounceValue } from './useDebounceValue';

describe('useDebounceValue', () => {
	beforeEach(() => {
		vi.useFakeTimers();
	});

	afterEach(() => {
		vi.useRealTimers();
	});

	it('updates only after the value has been stable for the delay', () => {
		const { result, rerender } = renderHook(({ value }) => useDebounceValue(value, 300), {
			initialProps: { value: 'flu' },
		});
		expect(result.current).toBe('flu');

		rerender({ value: 'flutt' });
		act(() => {
			vi.advanceTimersByTime(200);
		});
		rerender({ value: 'flutter' });
		act(() => {
			vi.advanceTimersByTime(200);
		});
		// The second change restarted the timer, so the old value is still returned.
		expect(result.current).toBe('flu');

		act(() => {
			vi.advanceTimersByTime(100);
		});
		expect(result.current).toBe('flutter');
	});
});
