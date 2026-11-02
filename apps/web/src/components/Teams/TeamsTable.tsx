'use client';

import { useDebounceValue, useTeams } from '@focus-sash/hooks';
import { Button, Card, CardHeader, CardTitle, DataTable, Input } from '@focus-sash/ui';
import { useState } from 'react';
import { useTeamColumns } from './useTeamColumns';

const PAGE_SIZE = 10;
const SEARCH_DEBOUNCE_MS = 300;

export const TeamsTable = () => {
	const [page, setPage] = useState(1);
	const [search, setSearch] = useState('');
	const [includeArchived, setIncludeArchived] = useState(false);
	const q = useDebounceValue(search.trim(), SEARCH_DEBOUNCE_MS);
	const { data, isFetching } = useTeams({
		page,
		pageSize: PAGE_SIZE,
		q: q || undefined,
		includeArchived,
	});
	const columns = useTeamColumns();

	return (
		<Card>
			<CardHeader className='justify-between'>
				<CardTitle>your teams</CardTitle>
				<span className='flex flex-wrap items-center gap-2'>
					<Button
						size='sm'
						variant={includeArchived ? 'secondary' : 'ghost'}
						aria-pressed={includeArchived}
						onClick={() => {
							setIncludeArchived((previous) => !previous);
							setPage(1);
						}}
					>
						{includeArchived ? 'hide archived' : 'show archived'}
					</Button>
					<Input
						className='max-w-xs'
						placeholder='> search teams'
						value={search}
						onChange={(event) => {
							setSearch(event.target.value);
							setPage(1);
						}}
					/>
				</span>
			</CardHeader>
			<DataTable
				columns={columns}
				data={data?.items ?? []}
				getRowId={(row) => row.id}
				isLoading={isFetching}
				emptyMessage='No teams yet — import one above'
				pagination={
					data
						? { page: data.page, pageSize: data.pageSize, total: data.total, onPageChange: setPage }
						: undefined
				}
			/>
		</Card>
	);
};
