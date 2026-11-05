'use client';

import { useImportJobs } from '@focus-sash/hooks';
import { Card, CardDescription, CardHeader, CardTitle } from '@focus-sash/ui';
import { useState } from 'react';
import { ImportHistoryTable } from './ImportHistoryTable';
import { ImportProgressCard } from './ImportProgressCard';
import { ImportQueueCard } from './ImportQueueCard';
import { SortMatchesCard } from './SortMatchesCard';
import { ShowdownImportForm } from './ShowdownImportForm';
import { TeamFileImportCard } from '../TeamFiles/TeamFileImportCard';

const PAGE_SIZE = 10;

/** Import form, the import queue, the selected import (the newest by default) and all imports. */
export const ShowdownReplayHub = () => {
	const [page, setPage] = useState(1);
	const [selectedJobId, setSelectedJobId] = useState<string | null>(null);
	const { data, isFetching } = useImportJobs({ page, pageSize: PAGE_SIZE });
	const shownJobId = selectedJobId ?? (page === 1 ? (data?.items[0]?.id ?? null) : null);

	return (
		<div className='flex flex-col gap-8'>
			<Card>
				<CardHeader className='flex-col items-start gap-1'>
					<CardTitle>import replays</CardTitle>
					<CardDescription>
						Each game is filed under the team you brought to it and Bo3 games are grouped into one
						match. Imports wait in a queue and run in the background, so you can leave this page.
					</CardDescription>
				</CardHeader>
				<ShowdownImportForm onQueued={setSelectedJobId} />
			</Card>
			<TeamFileImportCard />
			<ImportQueueCard />
			{shownJobId && <ImportProgressCard key={shownJobId} jobId={shownJobId} />}
			<ImportHistoryTable
				page={data}
				isLoading={isFetching}
				selectedJobId={shownJobId}
				onSelect={setSelectedJobId}
				onPageChange={setPage}
			/>
			<SortMatchesCard reviewLink />
		</div>
	);
};
