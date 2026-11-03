'use client';

import type { ImportJobPage } from '@focus-sash/contracts';
import { Card, CardHeader, CardTitle, DataTable } from '@focus-sash/ui';
import { useImportColumns } from './useImportColumns';

export interface IImportHistoryTableProps {
	page?: ImportJobPage;
	isLoading: boolean;
	selectedJobId: string | null;
	onSelect: (jobId: string) => void;
	onPageChange: (page: number) => void;
}

export const ImportHistoryTable = ({
	page,
	isLoading,
	selectedJobId,
	onSelect,
	onPageChange,
}: IImportHistoryTableProps) => {
	const columns = useImportColumns(selectedJobId, onSelect);

	return (
		<Card>
			<CardHeader>
				<CardTitle>past imports</CardTitle>
			</CardHeader>
			<DataTable
				columns={columns}
				data={page?.items ?? []}
				getRowId={(row) => row.id}
				isLoading={isLoading}
				emptyMessage='No imports yet — paste a replay link above'
				pagination={
					page
						? { page: page.page, pageSize: page.pageSize, total: page.total, onPageChange }
						: undefined
				}
			/>
		</Card>
	);
};
