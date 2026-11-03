'use client';

import { DataTable, type IDataTableProps } from '@focus-sash/ui';
import { useState } from 'react';

const PAGE_SIZE = 20;

/** DataTable over rows that are all in memory already (e.g. statistics), shown a page at a time. */
export const ClientPagedTable = <TRow,>({
	data,
	...props
}: Omit<IDataTableProps<TRow>, 'pagination'>) => {
	const [page, setPage] = useState(1);
	// A new report can be shorter than the page the user was on.
	const lastPage = Math.max(1, Math.ceil(data.length / PAGE_SIZE));
	const current = Math.min(page, lastPage);

	return (
		<DataTable
			{...props}
			data={data.slice((current - 1) * PAGE_SIZE, current * PAGE_SIZE)}
			pagination={
				data.length > PAGE_SIZE
					? { page: current, pageSize: PAGE_SIZE, total: data.length, onPageChange: setPage }
					: undefined
			}
		/>
	);
};
