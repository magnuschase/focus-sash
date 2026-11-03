'use client';

import type { PasrsMatchup } from '@focus-sash/contracts';
import { createColumnHelper, type ColumnDef } from '@tanstack/react-table';
import { useMemo } from 'react';
import { formatPercent } from '@/lib/formatPercent';
import { MonLabel } from '../Team/MonLabel';

const columnHelper = createColumnHelper<PasrsMatchup>();

export const useMatchupColumns = () =>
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
				columnHelper.accessor('beaten', { header: 'You won' }),
				columnHelper.display({
					id: 'winPct',
					header: 'Win % vs',
					cell: ({ row }) => formatPercent(row.original.winPct),
				}),
			] as ColumnDef<PasrsMatchup, unknown>[],
		[]
	);
