'use client';

import { useTeamArchetypes } from '@focus-sash/hooks';
import { Card, CardDescription, CardHeader, CardTitle, Spinner } from '@focus-sash/ui';
import Link from 'next/link';
import { ClientPagedTable } from './ClientPagedTable';
import { useArchetypeStatsColumns } from './useArchetypeStatsColumns';

/** How the team does against each archetype its opponents were tagged with. */
export const ArchetypeStats = ({ teamId }: { teamId: string }) => {
	const { data, isPending, isError } = useTeamArchetypes({ teamId });
	const columns = useArchetypeStatsColumns();

	return (
		<Card>
			<CardHeader className='flex-col items-start gap-1'>
				<CardTitle>against archetypes</CardTitle>
				<CardDescription>
					{data
						? `The record against every archetype the opponent teams were tagged with.${data.untaggedMatches ? ` ${data.untaggedMatches} ${data.untaggedMatches === 1 ? 'match has' : 'matches have'} no tag yet.` : ''}`
						: 'The record against every archetype the opponent teams were tagged with.'}{' '}
					<Link href='/archetypes' className='text-link hover:underline'>
						Manage archetypes
					</Link>
				</CardDescription>
			</CardHeader>
			{isPending && <Spinner className='mx-auto size-6' />}
			{isError && !data && <p className='text-sm text-muted'>The record could not be loaded.</p>}
			{data && (
				<ClientPagedTable
					columns={columns}
					data={data.archetypes}
					getRowId={(row) => row.archetype.id}
					emptyMessage='No tagged matches yet: add archetypes, or tag matches in the notebook'
				/>
			)}
		</Card>
	);
};
