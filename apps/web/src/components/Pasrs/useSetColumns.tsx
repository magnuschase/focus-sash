'use client';

import type { PasrsReport } from '@focus-sash/contracts';
import { createColumnHelper, type ColumnDef } from '@tanstack/react-table';
import { useMemo } from 'react';
import { MonSprites } from './MonSprites';
import { ReplayLinks } from './ReplayLinks';
import { ResultLabel } from './ResultLabel';

type SetRow = PasrsReport['matchByMatch'][number];

const columnHelper = createColumnHelper<SetRow>();

export const useSetColumns = () =>
	useMemo(
		() =>
			[
				columnHelper.accessor('opponent', { header: 'Opponent' }),
				columnHelper.display({
					id: 'result',
					header: 'Result',
					cell: ({ row }) => <ResultLabel result={row.original.result} />,
				}),
				columnHelper.accessor('games', {
					header: 'Games',
					cell: ({ getValue }) => <span className='font-mono'>{getValue()}</span>,
				}),
				columnHelper.display({
					id: 'six',
					header: 'Their six',
					cell: ({ row }) => <MonSprites mons={row.original.opponentSix} />,
				}),
				columnHelper.display({
					id: 'replays',
					header: 'Replays',
					cell: ({ row }) => <ReplayLinks urls={row.original.replays} />,
				}),
			] as ColumnDef<SetRow, unknown>[],
		[]
	);
