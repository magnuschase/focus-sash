'use client';

import type { PasrsReport } from '@focus-sash/contracts';
import { createColumnHelper, type ColumnDef } from '@tanstack/react-table';
import { useMemo } from 'react';
import { MonSprites } from './MonSprites';
import { ResultLabel } from './ResultLabel';

type GameRow = PasrsReport['gameByGame'][number];

const columnHelper = createColumnHelper<GameRow>();

export const useGameColumns = () =>
	useMemo(
		() =>
			[
				columnHelper.accessor('number', {
					header: '#',
					cell: ({ row }) => (
						<a
							href={row.original.url}
							target='_blank'
							rel='noreferrer'
							className='font-mono text-link hover:underline'
						>
							{row.original.number}
						</a>
					),
				}),
				columnHelper.accessor('opponent', {
					header: 'Opponent',
					cell: ({ row }) =>
						row.original.setGame
							? `${row.original.opponent} (G${row.original.setGame})`
							: row.original.opponent,
				}),
				columnHelper.display({
					id: 'result',
					header: 'Result',
					cell: ({ row }) => <ResultLabel result={row.original.result} />,
				}),
				columnHelper.display({
					id: 'leads',
					header: 'Your lead · back',
					cell: ({ row }) => (
						<span className='inline-flex items-center gap-2'>
							<MonSprites mons={row.original.leads} />
							<span className='text-subtle'>·</span>
							<MonSprites mons={row.original.back} />
						</span>
					),
				}),
				columnHelper.display({
					id: 'opponentLeads',
					header: 'Their lead · back',
					cell: ({ row }) => (
						<span className='inline-flex items-center gap-2'>
							<MonSprites mons={row.original.opponentLeads} />
							<span className='text-subtle'>·</span>
							<MonSprites mons={row.original.opponentBack} />
						</span>
					),
				}),
				columnHelper.display({
					id: 'megas',
					header: 'Megas',
					cell: ({ row }) => (
						<span className='inline-flex items-center gap-2'>
							<MonSprites mons={row.original.mega ? [row.original.mega] : []} />
							<span className='text-subtle'>vs</span>
							<MonSprites mons={row.original.opponentMega ? [row.original.opponentMega] : []} />
						</span>
					),
				}),
				columnHelper.display({
					id: 'sheets',
					header: 'Sheets',
					cell: ({ row }) => (row.original.openTeamSheets ? 'open' : 'closed'),
				}),
			] as ColumnDef<GameRow, unknown>[],
		[]
	);
