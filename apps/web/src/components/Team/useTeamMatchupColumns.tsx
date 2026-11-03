'use client';

import type { Matchup, WinRecord } from '@focus-sash/contracts';
import { createColumnHelper, type ColumnDef } from '@tanstack/react-table';
import { useMemo } from 'react';
import { formatPercent } from '@/lib/formatPercent';
import { MonLabel } from './MonLabel';
import { WinRate } from './WinRate';

const columnHelper = createColumnHelper<Matchup>();

const record = ({ wins, losses }: WinRecord) => `${wins}W–${losses}L`;

/**
 * Columns of the opponent Pokémon table: the record in the games and matches it was in the six,
 * then how often it was brought and the record when it was.
 */

export const useTeamMatchupColumns = () =>
	useMemo(
		() =>
			[
				columnHelper.display({
					id: 'mon',
					header: 'Opponent Pokémon',
					cell: ({ row }) => <MonLabel mon={row.original.mon} />,
				}),
				columnHelper.accessor((row) => row.vs.games, { id: 'present', header: 'In opponent team' }),
				columnHelper.display({
					id: 'record',
					header: 'Record vs',
					cell: ({ row }) => record(row.original.vs),
				}),
				columnHelper.display({
					id: 'winPct',
					header: 'Win % vs',
					cell: ({ row }) => <WinRate value={row.original.vs.winPct} />,
				}),
				columnHelper.display({
					id: 'matches',
					header: 'Matches vs',
					cell: ({ row }) => record(row.original.matches),
				}),
				columnHelper.accessor((row) => row.brought.games, { id: 'brought', header: 'Brought' }),
				columnHelper.display({
					id: 'attendance',
					header: 'Brought %',
					cell: ({ row }) => formatPercent(row.original.attendancePct),
				}),
				columnHelper.display({
					id: 'broughtRecord',
					header: 'When brought',
					cell: ({ row }) => (
						<span className='flex items-baseline gap-2'>
							{record(row.original.brought)}
							<WinRate value={row.original.brought.winPct} />
						</span>
					),
				}),
			] as ColumnDef<Matchup, unknown>[],
		[]
	);
