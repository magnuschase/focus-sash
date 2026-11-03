'use client';

import { IMPORT_JOB_STATUS } from '@focus-sash/contracts';
import { useImportEvents, useImportJobs } from '@focus-sash/hooks';

const UNFINISHED = {
	status: [IMPORT_JOB_STATUS.Queued, IMPORT_JOB_STATUS.Running],
	page: 1,
	pageSize: 1,
};

/**
 * Keeps imports live on every page while one waits or runs, so their games and progress show up
 * wherever the user is (e.g. after queueing from a dialog); the stream closes when none is left.
 */
export const ImportEvents = () => {
	const { data } = useImportJobs(UNFINISHED);
	useImportEvents(Boolean(data?.total));
	return null;
};
