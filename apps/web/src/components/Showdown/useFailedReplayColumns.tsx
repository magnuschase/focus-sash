'use client';

import type { ImportJobReplay } from '@focus-sash/contracts';
import { createColumnHelper, type ColumnDef } from '@tanstack/react-table';
import { useMemo } from 'react';

const columnHelper = createColumnHelper<ImportJobReplay>();

export const useFailedReplayColumns = () =>
	useMemo(
		() =>
			[
				columnHelper.accessor('url', {
					header: 'Replay',
					cell: ({ getValue }) => (
						<a
							href={getValue()}
							target='_blank'
							rel='noreferrer'
							className='block max-w-xs truncate font-mono text-xs text-link hover:underline sm:max-w-md'
						>
							{getValue()}
						</a>
					),
				}),
				columnHelper.display({
					id: 'reason',
					header: 'Reason',
					cell: ({ row }) => row.original.error?.message ?? '—',
				}),
			] as ColumnDef<ImportJobReplay, unknown>[],
		[]
	);
