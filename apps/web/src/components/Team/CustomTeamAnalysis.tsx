'use client';

import type { Matchup } from '@focus-sash/contracts';
import { Card, CardDescription, CardHeader, CardTitle, SelectFormField } from '@focus-sash/ui';
import { useState } from 'react';
import { formatPercent } from '@/lib/formatPercent';
import { MonLabel } from './MonLabel';
import { WinRate } from './WinRate';

const SLOTS = 6;
const EMPTY = 'none';

/**
 * Picks up to six Pokémon the team has met and shows the win rate against each and on average,
 * e.g. to size up a team seen in a tournament's standings.
 */
export const CustomTeamAnalysis = ({ table }: { table: Matchup[] }) => {
	const [picked, setPicked] = useState<string[]>(Array.from({ length: SLOTS }, () => EMPTY));
	const byId = new Map(table.map((row) => [row.mon.speciesId, row]));
	const options = [
		{ value: EMPTY, label: '—' },
		...[...table]
			.sort((a, b) => a.mon.name.localeCompare(b.mon.name))
			.map((row) => ({ value: row.mon.speciesId, label: row.mon.name })),
	];
	const chosen = picked.flatMap((speciesId) => byId.get(speciesId) ?? []);
	const rated = chosen.filter((row) => row.winPct !== null);
	const average = rated.length
		? rated.reduce((total, row) => total + (row.winPct ?? 0), 0) / rated.length
		: null;

	return (
		<Card>
			<CardHeader className='flex-col items-start gap-1'>
				<CardTitle>custom team analysis</CardTitle>
				<CardDescription>
					Pick an opposing team from Pokémon you have met to see how you did against each of them.
				</CardDescription>
			</CardHeader>
			<div className='grid gap-3 sm:grid-cols-2 lg:grid-cols-3'>
				{picked.map((speciesId, slot) => {
					const row = byId.get(speciesId);
					return (
						// Slots are fixed positions, so the index is their identity.
						<div key={slot} className='flex flex-col gap-2 rounded-lg bg-surface-raised p-3'>
							<SelectFormField
								name={`slot-${slot + 1}`}
								label={`#${slot + 1}`}
								options={options}
								value={speciesId}
								onChange={(value) =>
									setPicked((current) =>
										current.map((previous, index) => (index === slot ? value : previous))
									)
								}
								error={null}
								size='sm'
							/>
							{row && (
								<span className='flex items-center justify-between gap-2 text-sm'>
									<MonLabel mon={row.mon} size={28} />
									<span className='flex flex-col items-end'>
										<WinRate value={row.winPct} />
										<span className='font-mono text-xs text-subtle'>{`${row.faced} faced`}</span>
									</span>
								</span>
							)}
						</div>
					);
				})}
			</div>
			<p className='mt-4 text-sm'>
				{chosen.length
					? `Average win rate against them: ${formatPercent(average)}${rated.length < chosen.length ? ' (some were never brought against you)' : ''}`
					: 'Pick at least one Pokémon.'}
			</p>
		</Card>
	);
};
