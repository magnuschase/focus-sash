import type { LeadPair } from '@focus-sash/contracts';
import { Card, CardDescription, CardHeader, CardTitle } from '@focus-sash/ui';
import { formatGameCount } from '@/lib/formatGameCount';
import { formatPercent } from '@/lib/formatPercent';
import { MonSprites } from './MonSprites';
import { WinRate } from './WinRate';

/** Ranked lead pairs with games, share of games, win rate and record. */
export const LeadPairList = ({
	title,
	description,
	pairs,
}: {
	title: string;
	description: string;
	pairs: LeadPair[];
}) => (
	<Card>
		<CardHeader className='flex-col items-start gap-1'>
			<CardTitle>{title}</CardTitle>
			<CardDescription>{description}</CardDescription>
		</CardHeader>
		{pairs.length ? (
			<ol className='flex flex-col gap-2'>
				{pairs.map((pair, index) => (
					<li
						key={pair.mons.map((mon) => mon.speciesId).join('+')}
						className='flex items-center gap-3 rounded-lg bg-surface-raised px-3 py-2'
					>
						<span className='w-6 font-mono text-xs text-subtle'>{`#${index + 1}`}</span>
						<MonSprites mons={pair.mons} size={36} />
						<span className='flex min-w-0 flex-1 flex-col'>
							<span className='truncate text-sm'>
								{pair.mons.map((mon) => mon.name).join(' + ')}
							</span>
							<span className='text-xs text-muted'>
								{`${formatGameCount(pair.games)} (${formatPercent(pair.usagePct)})`}
							</span>
						</span>
						<span className='flex flex-col items-end'>
							<WinRate value={pair.winPct} />
							<span className='font-mono text-xs text-subtle'>{`${pair.wins}W–${pair.losses}L`}</span>
						</span>
					</li>
				))}
			</ol>
		) : (
			<p className='text-sm text-muted'>No leads recorded yet.</p>
		)}
	</Card>
);
