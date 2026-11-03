// @vitest-environment jsdom
import type { ImportJob, ImportJobPage } from '@focus-sash/contracts';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { act, renderHook } from '@testing-library/react';
import { createElement, type ReactNode } from 'react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { importKeys, teamDataKeys } from './queryKeys';
import { useImportEvents } from './useImportEvents';

const JOB_ID = '00000000-0000-4000-8000-000000000001';
const LIST = { page: 1, pageSize: 10 };

const job = (status: ImportJob['status'], processed: number, failed = 0): ImportJob => ({
	id: JOB_ID,
	kind: 'SHOWDOWN_REPLAYS',
	status,
	teamId: '00000000-0000-4000-8000-0000000000aa',
	total: 3,
	processed,
	imported: processed - failed,
	skipped: 0,
	failed,
	error: null,
	createdAt: '2026-11-03T10:00:00.000Z',
	startedAt: status === 'QUEUED' ? null : '2026-11-03T10:00:01.000Z',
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

const setup = () => {
	const client = new QueryClient({ defaultOptions: { queries: { retry: false } } });
	const page: ImportJobPage = { items: [job('RUNNING', 1)], page: 1, pageSize: 10, total: 1 };
	client.setQueryData(importKeys.list(LIST), page);
	const invalidate = vi.spyOn(client, 'invalidateQueries');
	const wrapper = ({ children }: { children: ReactNode }) =>
		createElement(QueryClientProvider, { client }, children);
	const { unmount } = renderHook(() => useImportEvents(), { wrapper });
	const source = FakeEventSource.instances.at(-1);
	const invalidated = () => invalidate.mock.calls.map(([filters]) => filters?.queryKey);
	return { client, unmount, source, invalidated };
};

describe('useImportEvents', () => {
	beforeEach(() => {
		vi.stubGlobal('EventSource', FakeEventSource);
	});

	afterEach(() => {
		vi.unstubAllGlobals();
	});

	it('writes progress into the import and every list that shows it', () => {
		const { client, source, invalidated } = setup();
		expect(source?.url).toBe('/api/v1/imports/events');

		act(() => source?.emit('progress', job('RUNNING', 2)));

		expect(client.getQueryData<ImportJob>(importKeys.detail(JOB_ID))?.processed).toBe(2);
		expect(client.getQueryData<ImportJobPage>(importKeys.list(LIST))?.items[0]?.processed).toBe(2);
		expect(invalidated()).toEqual([]);
	});

	it('refreshes lists on a status change, reports once it finished and failures as they come', () => {
		const { source, invalidated } = setup();

		act(() => source?.emit('progress', job('RUNNING', 2, 1)));
		expect(invalidated()).toEqual([importKeys.replayLists(JOB_ID)]);

		act(() => source?.emit('progress', job('SUCCEEDED', 3, 1)));
		expect(invalidated()).toEqual([
			importKeys.replayLists(JOB_ID),
			importKeys.lists(),
			...teamDataKeys,
		]);
	});

	it('catches up when the stream connects and closes it on unmount', () => {
		const { unmount, source, invalidated } = setup();

		act(() => source?.emit('open', {}));
		expect(invalidated()).toEqual([importKeys.all]);

		unmount();
		expect(source?.closed).toBe(true);
	});
});
