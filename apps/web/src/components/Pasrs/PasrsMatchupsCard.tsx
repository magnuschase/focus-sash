'use client';

import type { PasrsMatchup, PasrsReport } from '@focus-sash/contracts';
import { Card, CardDescription, CardHeader, CardTitle, MonoLabel } from '@focus-sash/ui';
import { formatPercent } from '@/lib/formatPercent';
import { ClientPagedTable } from '../Team/ClientPagedTable';
import { MonLabel } from '../Team/MonLabel';
import { useMatchupColumns } from './useMatchupColumns';

const Highlights = ({
	label,
	rows,
	value,
}: {
	label: string;
	rows: PasrsMatchup[];
	value: (row: PasrsMatchup) => string;
}) => (
	<div className='flex flex-col gap-2'>
		<MonoLabel>{label}</MonoLabel>
		{rows.length ? (
			<ol className='flex flex-col gap-1 text-sm'>
				{rows.map((row) => (
					<li key={row.mon.name} className='flex items-center justify-between gap-3'>
						<MonLabel mon={row.mon} size={28} />
						<span className='font-mono text-xs text-muted'>{value(row)}</span>
					</li>
				))}
			</ol>
		) : (
			<p className='text-xs text-subtle'>Needs a Pokémon seen more than 3 times.</p>
		)}
	</div>
);

const winRate = (row: PasrsMatchup) => `${formatPercent(row.winPct)} of ${row.faced}`;
const attendance = (row: PasrsMatchup) => `${formatPercent(row.attendancePct)} of ${row.present}`;

/** How the team does against each Pokémon it met, and how often opponents bring them. */
export const PasrsMatchupsCard = ({ matchups }: { matchups: PasrsReport['matchups'] }) => {
	const columns = useMatchupColumns();

	return (
		<Card>
			<CardHeader className='flex-col items-start gap-1'>
				<CardTitle>matchups</CardTitle>
				<CardDescription>
					Every Pokémon in an opponent&apos;s six: how often they brought it and how often you won
					when they did.
				</CardDescription>
			</CardHeader>
			<div className='mb-5 grid gap-6 sm:grid-cols-2 lg:grid-cols-4'>
				<Highlights label='Best against' rows={matchups.best} value={winRate} />
				<Highlights label='Worst against' rows={matchups.worst} value={winRate} />
				<Highlights label='Most brought' rows={matchups.highestAttendance} value={attendance} />
				<Highlights label='Least brought' rows={matchups.lowestAttendance} value={attendance} />
			</div>
			<ClientPagedTable
				columns={columns}
				data={matchups.table}
				getRowId={(row) => row.mon.name}
				emptyMessage='No opponents yet'
			/>
		</Card>
	);
};
