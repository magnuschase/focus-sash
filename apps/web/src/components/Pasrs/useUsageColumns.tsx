'use client';

import type { PasrsReport } from '@focus-sash/contracts';
import { createColumnHelper, type ColumnDef } from '@tanstack/react-table';
import { useMemo } from 'react';
import { formatPercent } from '@/lib/formatPercent';
import { MonLabel } from '../Team/MonLabel';

type UsageRow = PasrsReport['usage'][number];

const columnHelper = createColumnHelper<UsageRow>();

export const useUsageColumns = () =>
	useMemo(
		() =>
			[
				columnHelper.display({
					id: 'mon',
					header: 'Pokémon',
					cell: ({ row }) => <MonLabel mon={row.original.mon} />,
				}),
				columnHelper.display({
					id: 'brought',
					header: 'Brought',
					cell: ({ row }) =>
						`${row.original.brought.games} (${formatPercent(row.original.brought.usagePct)})`,
				}),
				columnHelper.display({
					id: 'broughtWin',
					header: 'Win % brought',
					cell: ({ row }) => formatPercent(row.original.brought.winPct),
				}),
				columnHelper.display({
					id: 'led',
					header: 'Led',
					cell: ({ row }) =>
						`${row.original.led.games} (${formatPercent(row.original.led.usagePct)})`,
				}),
				columnHelper.display({
					id: 'ledWin',
					header: 'Win % led',
					cell: ({ row }) => formatPercent(row.original.led.winPct),
				}),
				columnHelper.display({
					id: 'mega',
					header: 'Mega',
					cell: ({ row }) =>
						row.original.mega.games
							? `${row.original.mega.games} · ${formatPercent(row.original.mega.winPct)} won`
							: '—',
				}),
			] as ColumnDef<UsageRow, unknown>[],
		[]
	);
