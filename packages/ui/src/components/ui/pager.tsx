import { ChevronLeft, ChevronRight } from 'lucide-react';
import { Button } from './button';

export interface IServerPagination {
	page: number;
	pageSize: number;
	total: number;
	onPageChange: (page: number) => void;
}

/** "42 total · page 2 / 3" with previous / next buttons, for any list the API pages. */
export const Pager = ({ page, pageSize, total, onPageChange }: IServerPagination) => {
	const pageCount = Math.max(1, Math.ceil(total / pageSize));
	return (
		<span className='flex items-center justify-between gap-4 text-xs text-muted'>
			<span>{`${total} total · page ${page} / ${pageCount}`}</span>
			<span className='flex gap-1'>
				<Button
					size='icon'
					variant='ghost'
					aria-label='Previous page'
					disabled={page <= 1}
					onClick={() => onPageChange(page - 1)}
				>
					<ChevronLeft />
				</Button>
				<Button
					size='icon'
					variant='ghost'
					aria-label='Next page'
					disabled={page >= pageCount}
					onClick={() => onPageChange(page + 1)}
				>
					<ChevronRight />
				</Button>
			</span>
		</span>
	);
};
