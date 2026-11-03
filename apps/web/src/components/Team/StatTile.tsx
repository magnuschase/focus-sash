import { MonoLabel, cn } from '@focus-sash/ui';

const TONE = { default: '', success: 'text-success', danger: 'text-danger' } as const;

/** A big number with a label, e.g. the win rate. */
export const StatTile = ({
	label,
	value,
	detail,
	tone = 'default',
}: {
	label: string;
	value: string;
	detail?: string;
	tone?: keyof typeof TONE;
}) => (
	<div className='flex flex-col gap-1 rounded-xl border border-border/70 bg-surface px-4 py-3'>
		<MonoLabel>{label}</MonoLabel>
		<span className={cn('font-heading text-2xl', TONE[tone])}>{value}</span>
		{detail && <span className='text-xs text-muted'>{detail}</span>}
	</div>
);
