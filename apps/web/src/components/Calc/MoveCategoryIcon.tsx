import type { MoveCategory } from '@focus-sash/calc';
import { cn } from '@focus-sash/ui';

const COLORS: Record<MoveCategory, string> = {
	Physical: 'text-category-physical',
	Special: 'text-category-special',
	Status: 'text-category-status',
};

const BURST =
	'8,0.5 9.3,4.86 13.3,2.7 11.14,6.7 15.5,8 11.14,9.3 13.3,13.3 9.3,11.14 8,15.5 6.7,11.14 2.7,13.3 4.86,9.3 0.5,8 4.86,6.7 2.7,2.7 6.7,4.86';

/** A burst for a physical move, rings for a special one, a half-filled circle for a status one. */
export const MoveCategoryIcon = ({
	category,
	className,
}: {
	category: MoveCategory;
	className?: string;
}) => (
	<svg
		aria-hidden
		viewBox='0 0 16 16'
		fill='currentColor'
		className={cn('size-4', COLORS[category], className)}
	>
		{category === 'Physical' && <polygon points={BURST} />}
		{category === 'Special' && (
			<>
				<circle cx='8' cy='8' r='6.5' fill='none' stroke='currentColor' strokeWidth='2' />
				<circle cx='8' cy='8' r='2.5' />
			</>
		)}
		{category === 'Status' && (
			<>
				<circle cx='8' cy='8' r='6.5' fill='none' stroke='currentColor' strokeWidth='1.5' />
				<path d='M8 1.5a6.5 6.5 0 0 1 0 13z' />
			</>
		)}
	</svg>
);
