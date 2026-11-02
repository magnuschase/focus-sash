'use client';

import {
	flexRender,
	getCoreRowModel,
	useReactTable,
	type ColumnDef,
	type PaginationState,
} from '@tanstack/react-table';
import { ChevronLeft, ChevronRight } from 'lucide-react';
import { cn } from '../../lib/cn';
import { Button } from '../Button/Button';
import { Spinner } from '../Spinner/Spinner';

export interface IServerPagination {
	page: number;
	pageSize: number;
	total: number;
	onPageChange: (page: number) => void;
}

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
				<footer className='flex items-center justify-between gap-4 border-t border-border/60 px-4 py-3 text-xs text-muted'>
					<span className='flex items-center gap-2'>
						{isLoading && <Spinner />}
						{pagination && `${pagination.total} total · page ${pagination.page} / ${pageCount}`}
					</span>
					{pagination && (
						<span className='flex gap-1'>
							<Button
								size='icon'
								variant='ghost'
								aria-label='Previous page'
								disabled={pagination.page <= 1}
								onClick={() => pagination.onPageChange(pagination.page - 1)}
							>
								<ChevronLeft />
							</Button>
							<Button
								size='icon'
								variant='ghost'
								aria-label='Next page'
								disabled={pagination.page >= pageCount}
								onClick={() => pagination.onPageChange(pagination.page + 1)}
							>
								<ChevronRight />
							</Button>
						</span>
					)}
				</footer>
			)}
		</div>
	);
};
