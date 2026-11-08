'use client';

import { ApiRequestError, useAdminUsers, useDebounceValue } from '@focus-sash/hooks';
import { Card, CardDescription, CardHeader, CardTitle, DataTable, Input } from '@focus-sash/ui';
import { useState } from 'react';
import { useAdminUserColumns } from './useAdminUserColumns';

const PAGE_SIZE = 10;
const SEARCH_DEBOUNCE_MS = 300;

export const AdminUsersTable = () => {
	const [page, setPage] = useState(1);
	const [search, setSearch] = useState('');
	// Query the API only once the user stops typing.
	const q = useDebounceValue(search.trim(), SEARCH_DEBOUNCE_MS);
	const { data, isFetching, error } = useAdminUsers({
		page,
		pageSize: PAGE_SIZE,
		q: q || undefined,
	});
	const columns = useAdminUserColumns();

	if (error instanceof ApiRequestError && error.status === 403) {
		return (
			<Card>
				<CardTitle>Admins only</CardTitle>
				<CardDescription className='mt-2'>
					You need the admin role to see this page.
				</CardDescription>
			</Card>
		);
	}

	return (
		<Card>
			<CardHeader className='justify-between'>
				<CardTitle>users</CardTitle>
				<Input
					className='max-w-xs'
					placeholder='> search name or e-mail'
					value={search}
					onChange={(event) => {
						setSearch(event.target.value);
						setPage(1);
					}}
				/>
			</CardHeader>
			<DataTable
				columns={columns}
				data={data?.items ?? []}
				getRowId={(row) => row.id}
				isLoading={isFetching}
				emptyMessage={error && !data ? 'The users could not be loaded' : 'No users match'}
				pagination={
					data
						? { page: data.page, pageSize: data.pageSize, total: data.total, onPageChange: setPage }
						: undefined
				}
			/>
		</Card>
	);
};
