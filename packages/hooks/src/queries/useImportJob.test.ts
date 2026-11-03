// @vitest-environment jsdom
import type { ImportJob } from '@focus-sash/contracts';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { act, renderHook, waitFor } from '@testing-library/react';
import { createElement, type ReactNode } from 'react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { useImportJob } from './useImportJob';

const JOB_ID = '00000000-0000-4000-8000-000000000001';

const job = (status: ImportJob['status'], processed: number): ImportJob => ({
	id: JOB_ID,
	kind: 'SHOWDOWN_REPLAYS',
	status,
	teamId: '00000000-0000-4000-8000-0000000000aa',
	total: 2,
	processed,
	imported: processed,
	skipped: 0,
	failed: 0,
	error: null,
	createdAt: '2026-11-03T10:00:00.000Z',
	startedAt: '2026-11-03T10:00:01.000Z',
	finishedAt: status === 'SUCCEEDED' ? '2026-11-03T10:00:09.000Z' : null,
});

/** Stands in for the browser's EventSource, so tests can push server-sent events. */
class FakeEventSource {
	static readonly instances: FakeEventSource[] = [];

	readonly listeners = new Map<string, (event: MessageEvent<string>) => void>();

	closed = false;

	constructor(readonly url: string) {
		FakeEventSource.instances.push(this);
	}

	addEventListener(type: string, listener: (event: MessageEvent<string>) => void) {
		this.listeners.set(type, listener);
	}

	close() {
		this.closed = true;
	}

	emit(type: string, data: unknown) {
		this.listeners.get(type)?.(new MessageEvent(type, { data: JSON.stringify(data) }));
	}
}

describe('useImportJob', () => {
	beforeEach(() => {
		vi.stubGlobal('EventSource', FakeEventSource);
		vi.stubGlobal(
			'fetch',
			vi.fn(() => Promise.resolve(new Response(JSON.stringify(job('RUNNING', 0)))))
		);
	});

	afterEach(() => {
		vi.unstubAllGlobals();
	});

	it('follows the server-sent progress and stops listening once the import has finished', async () => {
		const client = new QueryClient({ defaultOptions: { queries: { retry: false } } });
		const wrapper = ({ children }: { children: ReactNode }) =>
			createElement(QueryClientProvider, { client }, children);
		const { result } = renderHook(() => useImportJob(JOB_ID), { wrapper });

		await waitFor(() => expect(result.current.data?.status).toBe('RUNNING'));
		const [source] = FakeEventSource.instances;
		expect(source?.url).toBe(`/api/v1/imports/${JOB_ID}/events`);

		act(() => source?.emit('progress', job('RUNNING', 1)));
		await waitFor(() => expect(result.current.data?.processed).toBe(1));

		act(() => source?.emit('progress', job('SUCCEEDED', 2)));
		await waitFor(() => expect(result.current.data?.status).toBe('SUCCEEDED'));
		expect(source?.closed).toBe(true);
	});
});
