import type { PickMon } from '@focus-sash/contracts';
import { cn } from '@focus-sash/ui';
import { MonSprites } from './MonSprites';

/**
 * The four picks of one side: the two leads, then the two in the back. `stacked` saves room on a
 * phone: the leads one over the other, and the back in a column beside them.
 */
export const PickRow = ({
	picks,
	size = 32,
	stacked = false,
}: {
	picks: PickMon[];
	size?: number;
	stacked?: boolean;
}) => {
	const column = cn(stacked && 'max-sm:flex-col max-sm:items-start');
	return (
		<span className={cn('inline-flex items-center gap-2', stacked && 'max-sm:items-start')}>
			<MonSprites mons={picks.slice(0, 2)} size={size} className={column} />
			{picks.length > 2 && (
				<>
					<span
						aria-hidden
						className={cn('h-5 w-px bg-border-strong', stacked && 'max-sm:hidden')}
					/>
					<MonSprites mons={picks.slice(2)} size={size} className={column} />
				</>
			)}
		</span>
	);
};
