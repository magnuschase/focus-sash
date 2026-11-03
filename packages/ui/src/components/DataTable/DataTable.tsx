'use client';

import {
	flexRender,
	getCoreRowModel,
	useReactTable,
	type ColumnDef,
	type PaginationState,
} from '@tanstack/react-table';
import { cn } from '../../lib/cn';
import { Pager, type IServerPagination } from '../ui/pager';
import { Spinner } from '../ui/spinner';

export interface IDataTableProps<TRow> {
	columns: ColumnDef<TRow, unknown>[];
	data: TRow[];
	/** Server-side pagination (the API returns `{ items, page, pageSize, total }`). */
	pagination?: IServerPagination;
	isLoading?: boolean;
	emptyMessage?: string;
	getRowId?: (row: TRow) => string;
	className?: string;
}

export const DataTable = <TRow,>({
	columns,
	data,
	pagination,
	isLoading = false,
	emptyMessage = 'No data',
	getRowId,
	className,
}: IDataTableProps<TRow>) => {
	const paginationState: PaginationState = {
		pageIndex: (pagination?.page ?? 1) - 1,
		pageSize: pagination?.pageSize ?? data.length,
	};
	const pageCount = pagination ? Math.max(1, Math.ceil(pagination.total / pagination.pageSize)) : 1;

	const table = useReactTable({
		data,
		columns,
		getRowId,
		getCoreRowModel: getCoreRowModel(),
		manualPagination: true,
		pageCount,
		state: { pagination: paginationState },
	});

	return (
		<div className={cn('overflow-hidden rounded-xl border border-border/70', className)}>
			<div className='overflow-x-auto'>
				<table className='w-full font-mono text-sm'>
					<thead className='bg-surface-raised text-left text-xs tracking-wider text-muted uppercase'>
						{table.getHeaderGroups().map((headerGroup) => (
							<tr key={headerGroup.id}>
								{headerGroup.headers.map((header) => (
									<th key={header.id} className='px-4 py-3 font-normal'>
										{header.isPlaceholder
											? null
											: flexRender(header.column.columnDef.header, header.getContext())}
									</th>
								))}
							</tr>
						))}
					</thead>
					<tbody>
						{table.getRowModel().rows.map((row) => (
							<tr key={row.id} className='border-t border-border/60 hover:bg-surface-raised/50'>
								{row.getVisibleCells().map((cell) => (
									<td key={cell.id} className='px-4 py-3'>
										{flexRender(cell.column.columnDef.cell, cell.getContext())}
									</td>
								))}
							</tr>
						))}
						{!isLoading && data.length === 0 && (
							<tr>
								<td colSpan={columns.length} className='px-4 py-10 text-center text-muted'>
									{emptyMessage}
								</td>
							</tr>
						)}
					</tbody>
				</table>
			</div>
			{(pagination || isLoading) && (
				<footer className='flex items-center gap-3 border-t border-border/60 px-4 py-3 text-xs text-muted'>
					{isLoading && <Spinner />}
					{pagination && (
						<span className='flex-1'>
							<Pager {...pagination} />
						</span>
					)}
				</footer>
			)}
		</div>
	);
};
