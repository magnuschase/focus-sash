'use client';

import type { ImportJob } from '@focus-sash/contracts';
import { useEffect, useRef, useState } from 'react';

/** Progress older than this does not count towards the speed. */
const WINDOW_MS = 60_000;
/** Shorter measurements are too noisy to show. */
const MIN_SPAN_MS = 5_000;

interface ISample {
	at: number;
	processed: number;
}

/**
 * Replays per second of the running import, measured from the progress the page has seen over the
 * last minute; null until it has watched long enough (or when nothing runs).
 */
export const useImportRate = (job: Pick<ImportJob, 'id' | 'processed'> | null) => {
	const [rate, setRate] = useState<number | null>(null);
	const samples = useRef<{ jobId: string | null; list: ISample[] }>({ jobId: null, list: [] });
	const jobId = job?.id ?? null;
	const processed = job?.processed ?? 0;

	useEffect(() => {
		if (jobId === null) {
			samples.current = { jobId: null, list: [] };
			setRate(null);
			return;
		}
		const now = Date.now();
		const previous = samples.current.jobId === jobId ? samples.current.list : [];
		const list = [
			...previous.filter((sample) => sample.at >= now - WINDOW_MS),
			{ at: now, processed },
		];
		samples.current = { jobId, list };
		const [first] = list;
		const span = first ? now - first.at : 0;
		setRate(first && span >= MIN_SPAN_MS ? ((processed - first.processed) * 1000) / span : null);
	}, [jobId, processed]);

	return rate;
};
