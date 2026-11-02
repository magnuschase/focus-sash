'use client';

import type { Team } from '@focus-sash/contracts';
import { useFormats } from '@focus-sash/hooks';
import { TeamStrip } from '@focus-sash/ui';
import { createColumnHelper, type ColumnDef } from '@tanstack/react-table';
import Link from 'next/link';
import { useMemo } from 'react';
import { formatLabel } from '@/lib/formats';
import { TeamRowActionButton } from './TeamRowActionButton';
import { TeamStatus } from './TeamStatus';

const columnHelper = createColumnHelper<Team>();

export const useTeamColumns = () => {
	const { data: formats = [] } = useFormats();

	return useMemo(() => {
		const formatsById = new Map(formats.map((format) => [format.id, format]));
		return [
			columnHelper.accessor('name', {
				header: 'Team',
				cell: ({ row }) => (
					<Link
						href={`/teams/${row.original.id}`}
						className='flex flex-col gap-2 hover:text-accent-soft'
					>
						<span className='font-sans text-base'>{row.original.name}</span>
						<TeamStrip
							size={32}
							members={row.original.members.map((member) => ({
								spriteId: member.species.spriteId,
								name: member.species.name,
							}))}
						/>
					</Link>
				),
			}),
			columnHelper.accessor('formatId', {
				header: 'Format',
				cell: ({ getValue }) => {
					const format = formatsById.get(getValue());
					return format ? formatLabel(format) : getValue();
				},
			}),
			columnHelper.display({
				id: 'status',
				header: 'Status',
				cell: ({ row }) => <TeamStatus team={row.original} />,
			}),
			columnHelper.accessor('updatedAt', {
				header: 'Updated',
				cell: ({ getValue }) => new Date(getValue()).toLocaleDateString(),
			}),
			columnHelper.display({
				id: 'actions',
				header: '',
				cell: ({ row }) => {
					const team = row.original;
					if (team.archivedAt) {
						return <TeamRowActionButton team={team} action='restore' />;
					}
					return team.isActive ? null : <TeamRowActionButton team={team} action='activate' />;
				},
			}),
		] as ColumnDef<Team, unknown>[];
	}, [formats]);
};
