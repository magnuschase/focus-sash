'use client';

import type { LeadPair, TeamArchetypes, WinRecord } from '@focus-sash/contracts';
import { createColumnHelper, type ColumnDef } from '@tanstack/react-table';
import { useMemo } from 'react';
import { MonSprites } from './MonSprites';
import { WinRate } from './WinRate';
import { ColorDot } from '../Palette/ColorDot';

type ArchetypeRow = TeamArchetypes['archetypes'][number];

const columnHelper = createColumnHelper<ArchetypeRow>();

const Record = ({ record }: { record: WinRecord }) => (
	<span className='flex items-baseline gap-2'>
		<span className='font-mono'>{`${record.wins}W–${record.losses}L`}</span>
		<WinRate value={record.winPct} className='text-xs' />
	</span>
);

const Pair = ({ pair, detail }: { pair: LeadPair | null; detail: (pair: LeadPair) => string }) =>
	pair ? (
		<span className='flex items-center gap-2'>
			<MonSprites mons={pair.mons} size={28} />
			<span className='font-mono text-xs text-muted'>{detail(pair)}</span>
		</span>
	) : (
		<span className='text-subtle'>—</span>
	);

/** Columns of the table of archetypes: the records against each, then the leads and brings. */
export const useArchetypeStatsColumns = () =>
	useMemo(
		() =>
			[
				columnHelper.display({
					id: 'archetype',
					header: 'Archetype',
					cell: ({ row }) => {
						const { name, color, preset, byHand } = row.original.archetype;
						return (
							<span className='flex flex-wrap items-center gap-2'>
								<span className='flex items-center gap-2'>
									<ColorDot color={color} />
									{name}
								</span>
								{(preset || byHand) && (
									<span className='rounded bg-surface-raised px-1.5 py-0.5 font-mono text-[0.6rem] tracking-wider text-muted uppercase'>
										{preset ? 'preset' : 'by hand'}
									</span>
								)}
							</span>
						);
					},
				}),
				columnHelper.display({
					id: 'matches',
					header: 'Matches',
					cell: ({ row }) => <Record record={row.original.matches} />,
				}),
				columnHelper.display({
					id: 'games',
					header: 'Games',
					cell: ({ row }) => <Record record={row.original.games} />,
				}),
				columnHelper.display({
					id: 'mostCommonLead',
					header: 'Most common lead',
					cell: ({ row }) => (
						<Pair pair={row.original.mostCommonLeadPair} detail={(pair) => `×${pair.games}`} />
					),
				}),
				columnHelper.display({
					id: 'bestLead',
					header: 'Best lead',
					cell: ({ row }) => (
						<Pair
							pair={row.original.bestLeadPair}
							detail={(pair) => `${pair.wins}W–${pair.losses}L`}
						/>
					),
				}),
				columnHelper.display({
					id: 'mostBrought',
					header: 'Brought most',
					cell: ({ row }) => (
						<MonSprites mons={row.original.mostBrought.map((entry) => entry.mon)} size={28} />
					),
				}),
			] as ColumnDef<ArchetypeRow, unknown>[],
		[]
	);
