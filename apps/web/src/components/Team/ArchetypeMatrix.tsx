'use client';

import type { ArchetypeMatrix as Matrix } from '@focus-sash/contracts';
import { useArchetypeMatrix, useTeam } from '@focus-sash/hooks';
import {
	Card,
	CardDescription,
	CardHeader,
	CardTitle,
	DataTable,
	Spinner,
	cn,
} from '@focus-sash/ui';
import { createColumnHelper, type ColumnDef } from '@tanstack/react-table';
import Link from 'next/link';
import { useMemo } from 'react';
import { MonSprites } from './MonSprites';
import { WinRate } from './WinRate';
import { ColorDot } from '../Palette/ColorDot';

type Row = Matrix['archetypes'][number];

const columnHelper = createColumnHelper<Row>();

/**
 * The archetype matrix: every archetype the user's teams of this format met, against each of those
 * teams, by the record of their games; the team in view is marked.
 */
export const ArchetypeMatrix = ({ teamId }: { teamId: string }) => {
	const { data: team } = useTeam(teamId);
	const { data: matrix, isPending } = useArchetypeMatrix(team?.formatId);

	const columns = useMemo(() => {
		if (!matrix) {
			return [];
		}
		const cells = new Map(matrix.cells.map((cell) => [`${cell.archetypeId}:${cell.teamId}`, cell]));
		return [
			columnHelper.display({
				id: 'archetype',
				header: 'Archetype',
				cell: ({ row }) => (
					<span className='flex items-center gap-2'>
						<ColorDot color={row.original.color} />
						{row.original.name}
					</span>
				),
			}),
			...matrix.teams.map((column) =>
				columnHelper.display({
					id: column.id,
					header: () => (
						<span
							className={cn(
								'flex flex-col items-start gap-1 normal-case',
								column.id === teamId && 'text-accent-soft'
							)}
						>
							<MonSprites mons={column.six} size={20} />
							<span className='tracking-normal'>
								{column.id === teamId ? `${column.name} (this team)` : column.name}
								{column.archived && ' · archived'}
							</span>
						</span>
					),
					cell: ({ row }) => {
						const cell = cells.get(`${row.original.id}:${column.id}`);
						return cell ? (
							<span className='flex flex-col'>
								<WinRate value={cell.winPct} />
								<span className='font-mono text-xs text-muted'>{`${cell.wins}W–${cell.losses}L`}</span>
							</span>
						) : (
							<span className='text-subtle'>—</span>
						);
					},
				})
			),
		] as ColumnDef<Row, unknown>[];
	}, [matrix, teamId]);

	return (
		<Card>
			<CardHeader className='flex-col items-start gap-1'>
				<CardTitle>archetype matrix</CardTitle>
				<CardDescription>
					How each of your teams of this format did against each archetype, by the record of its
					games.{' '}
					<Link href='/archetypes' className='text-link hover:underline'>
						Manage archetypes
					</Link>
				</CardDescription>
			</CardHeader>
			{isPending && <Spinner className='mx-auto size-6' />}
			{matrix && (
				<div className='overflow-x-auto'>
					<DataTable
						columns={columns}
						data={matrix.archetypes}
						getRowId={(row) => row.id}
						emptyMessage='No tagged games yet: add archetypes, or tag matches in the notebook'
					/>
				</div>
			)}
		</Card>
	);
};
