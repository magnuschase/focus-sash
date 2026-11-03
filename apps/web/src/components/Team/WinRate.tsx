import { cn } from '@focus-sash/ui';
import { formatPercent } from '@/lib/formatPercent';

/** A win rate: green from 60%, red under 50%. */
export const WinRate = ({ value, className }: { value: number | null; className?: string }) => (
	<span
		className={cn(
			'font-mono',
			value !== null && value >= 60 && 'text-success',
			value !== null && value < 50 && 'text-danger',
			className
		)}
	>
		{formatPercent(value)}
	</span>
);
