'use client';

import type { Matchup } from '@focus-sash/contracts';
import { createColumnHelper, type ColumnDef } from '@tanstack/react-table';
import { useMemo } from 'react';
import { formatPercent } from '@/lib/formatPercent';
import { MonLabel } from './MonLabel';
import { WinRate } from './WinRate';

const columnHelper = createColumnHelper<Matchup>();

export const useTeamMatchupColumns = () =>
	useMemo(
		() =>
			[
				columnHelper.display({
					id: 'mon',
					header: 'Opponent Pokémon',
					cell: ({ row }) => <MonLabel mon={row.original.mon} />,
				}),
				columnHelper.accessor('present', { header: 'In their six' }),
				columnHelper.accessor('faced', { header: 'Brought' }),
				columnHelper.display({
					id: 'attendance',
					header: 'Brought %',
					cell: ({ row }) => formatPercent(row.original.attendancePct),
				}),
				columnHelper.display({
					id: 'record',
					header: 'Record vs',
					cell: ({ row }) => `${row.original.wins}W–${row.original.losses}L`,
				}),
				columnHelper.display({
					id: 'winPct',
					header: 'Win % vs',
					cell: ({ row }) => <WinRate value={row.original.winPct} />,
				}),
			] as ColumnDef<Matchup, unknown>[],
		[]
	);
