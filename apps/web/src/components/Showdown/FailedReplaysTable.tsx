'use client';

import { IMPORT_REPLAY_STATUS } from '@focus-sash/contracts';
import { useImportJobReplays } from '@focus-sash/hooks';
import { DataTable, MonoLabel } from '@focus-sash/ui';
import { useState } from 'react';
import { useFailedReplayColumns } from './useFailedReplayColumns';

const PAGE_SIZE = 10;

/** The replays of an import that could not be imported, with the reason for each. */
export const FailedReplaysTable = ({ jobId }: { jobId: string }) => {
	const [page, setPage] = useState(1);
	const { data, isFetching } = useImportJobReplays(jobId, {
		status: IMPORT_REPLAY_STATUS.Failed,
		page,
		pageSize: PAGE_SIZE,
	});
	const columns = useFailedReplayColumns();

	return (
		<div className='mt-5 flex flex-col gap-2'>
			<MonoLabel>Not imported</MonoLabel>
			<DataTable
				columns={columns}
				data={data?.items ?? []}
				getRowId={(row) => String(row.position)}
				isLoading={isFetching}
				emptyMessage='Every replay so far was imported'
				pagination={
					data
						? { page: data.page, pageSize: data.pageSize, total: data.total, onPageChange: setPage }
						: undefined
				}
			/>
		</div>
	);
};
