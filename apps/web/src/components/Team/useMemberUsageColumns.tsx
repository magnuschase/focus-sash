'use client';

import type { TeamUsage, UsageRecord } from '@focus-sash/contracts';
import { createColumnHelper, type ColumnDef } from '@tanstack/react-table';
import { useMemo } from 'react';
import { formatPercent } from '@/lib/formatPercent';
import { MonLabel } from './MonLabel';
import { WinRate } from './WinRate';

type MemberRow = TeamUsage['members'][number];

const columnHelper = createColumnHelper<MemberRow>();

const Count = ({ record }: { record: UsageRecord }) =>
	record.games ? (
		<span className='flex flex-col'>
			<span>{record.games}</span>
			<span className='text-xs text-subtle'>{formatPercent(record.usagePct)}</span>
		</span>
	) : (
		<span className='text-subtle'>—</span>
	);

const usageColumns = (key: 'brought' | 'led' | 'mega', label: string) => [
	columnHelper.display({
		id: key,
		header: label,
		cell: ({ row }) => <Count record={row.original[key]} />,
	}),
	columnHelper.display({
		id: `${key}Win`,
		header: `Win %`,
		cell: ({ row }) =>
			row.original[key].games ? (
				<WinRate value={row.original[key].winPct} />
			) : (
				<span className='text-subtle'>—</span>
			),
	}),
];

export const useMemberUsageColumns = () =>
	useMemo(
		() =>
			[
				columnHelper.display({
					id: 'mon',
					header: 'Pokémon',
					cell: ({ row }) => <MonLabel mon={row.original.mon} />,
				}),
				...usageColumns('brought', 'Brought'),
				...usageColumns('led', 'Led'),
				...usageColumns('mega', 'Mega'),
			] as ColumnDef<MemberRow, unknown>[],
		[]
	);
