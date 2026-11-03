'use client';

import { useImportEvents, useImportJobs } from '@focus-sash/hooks';
import Link from 'next/link';
import { useState } from 'react';
import { ImportHistoryTable } from './ImportHistoryTable';
import { ImportProgressCard } from './ImportProgressCard';
import { ImportQueueCard } from './ImportQueueCard';
import { RefileImportsCard } from './RefileImportsCard';
import { ShowdownImportForm } from './ShowdownImportForm';

const PAGE_SIZE = 10;

/** Import form, the import queue, the selected import (the newest by default) and all imports. */
export const ShowdownReplayHub = () => {
	useImportEvents();
	const [page, setPage] = useState(1);
	const [selectedJobId, setSelectedJobId] = useState<string | null>(null);
	const { data, isFetching } = useImportJobs({ page, pageSize: PAGE_SIZE });
	const shownJobId = selectedJobId ?? (page === 1 ? (data?.items[0]?.id ?? null) : null);

	return (
		<div className='flex flex-col gap-8'>
			<Link href='/sd/report' className='self-end text-sm text-link hover:underline'>
				PASRS report →
			</Link>
			<ShowdownImportForm onQueued={setSelectedJobId} />
			<ImportQueueCard />
			{shownJobId && <ImportProgressCard key={shownJobId} jobId={shownJobId} />}
			<ImportHistoryTable
				page={data}
				isLoading={isFetching}
				selectedJobId={shownJobId}
				onSelect={setSelectedJobId}
				onPageChange={setPage}
			/>
			<RefileImportsCard />
		</div>
	);
};
