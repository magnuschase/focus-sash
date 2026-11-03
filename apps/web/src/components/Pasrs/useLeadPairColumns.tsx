'use client';

import type { PasrsReport } from '@focus-sash/contracts';
import { createColumnHelper, type ColumnDef } from '@tanstack/react-table';
import { useMemo } from 'react';
import { formatPercent } from '@/lib/formatPercent';
import { MonSprites } from './MonSprites';

type LeadPairRow = PasrsReport['leadCombos'][number];

const columnHelper = createColumnHelper<LeadPairRow>();

export const useLeadPairColumns = () =>
	useMemo(
		() =>
			[
				columnHelper.display({
					id: 'pair',
					header: 'Lead',
					cell: ({ row }) => (
						<span className='inline-flex items-center gap-2'>
							<MonSprites mons={row.original.mons} />
							{row.original.mons.map((mon) => mon.name).join(' + ')}
						</span>
					),
				}),
				columnHelper.accessor('led', { header: 'Led' }),
				columnHelper.accessor('wins', { header: 'Won' }),
				columnHelper.display({
					id: 'winPct',
					header: 'Win %',
					cell: ({ row }) => formatPercent(row.original.winPct),
				}),
			] as ColumnDef<LeadPairRow, unknown>[],
		[]
	);
