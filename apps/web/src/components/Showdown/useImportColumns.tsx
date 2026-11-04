'use client';

import { IMPORT_JOB_KIND, type ImportJob } from '@focus-sash/contracts';
import { Button } from '@focus-sash/ui';
import { createColumnHelper, type ColumnDef } from '@tanstack/react-table';
import { useMemo } from 'react';
import { ImportStatus } from './ImportStatus';
import { importSummary } from './importSummary';

const columnHelper = createColumnHelper<ImportJob>();

const KIND_LABEL = {
	[IMPORT_JOB_KIND.ShowdownReplays]: 'replay links',
	[IMPORT_JOB_KIND.ShowdownUser]: 'Showdown name',
	[IMPORT_JOB_KIND.LimitlessTournament]: 'Limitless tournament',
} as const;

export const useImportColumns = (selectedJobId: string | null, onSelect: (jobId: string) => void) =>
	useMemo(
		() =>
			[
				columnHelper.accessor('createdAt', {
					header: 'Started',
					cell: ({ getValue }) => new Date(getValue()).toLocaleString(),
				}),
				columnHelper.accessor('kind', {
					header: 'From',
					cell: ({ getValue }) => KIND_LABEL[getValue()],
				}),
				columnHelper.display({
					id: 'status',
					header: 'Status',
					cell: ({ row }) => <ImportStatus job={row.original} />,
				}),
				columnHelper.display({
					id: 'result',
					header: 'Result',
					cell: ({ row }) => importSummary(row.original),
				}),
				columnHelper.display({
					id: 'actions',
					header: '',
					cell: ({ row }) =>
						row.original.id === selectedJobId ? null : (
							<Button size='sm' variant='ghost' onClick={() => onSelect(row.original.id)}>
								details
							</Button>
						),
				}),
			] as ColumnDef<ImportJob, unknown>[],
		[selectedJobId, onSelect]
	);
