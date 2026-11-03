import type { Matchup } from '@focus-sash/contracts';
import { MonoLabel } from '@focus-sash/ui';
import { MonLabel } from './MonLabel';

/** A short ranked list, e.g. the best matchups; `value` is shown on the right. */
export const MatchupHighlights = ({
	label,
	rows,
	value,
	detail,
}: {
	label: string;
	rows: Matchup[];
	value: (row: Matchup) => React.ReactNode;
	detail: (row: Matchup) => string;
}) => (
	<div className='flex flex-col gap-2 rounded-xl border border-border/70 bg-surface p-4'>
		<MonoLabel>{label}</MonoLabel>
		{rows.length ? (
			<ol className='flex flex-col gap-1.5'>
				{rows.map((row, index) => (
					<li key={row.mon.speciesId} className='flex items-center gap-2 text-sm'>
						<span className='w-5 font-mono text-xs text-subtle'>{`#${index + 1}`}</span>
						<span className='min-w-0 flex-1 truncate'>
							<MonLabel mon={row.mon} size={28} />
						</span>
						<span className='flex flex-col items-end'>
							{value(row)}
							<span className='font-mono text-xs text-subtle'>{detail(row)}</span>
						</span>
					</li>
				))}
			</ol>
		) : (
			<p className='text-xs text-subtle'>Not enough games yet.</p>
		)}
	</div>
);
