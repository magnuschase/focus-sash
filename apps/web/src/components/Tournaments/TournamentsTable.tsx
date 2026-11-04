'use client';

import type { Tournament } from '@focus-sash/contracts';
import { useTournamentAction, useTournaments } from '@focus-sash/hooks';
import {
	Card,
	CardDescription,
	CardHeader,
	CardTitle,
	DataTable,
	Spinner,
	toast,
} from '@focus-sash/ui';
import { useCallback, useState } from 'react';
import { useTournamentColumns } from './useTournamentColumns';

const PAGE_SIZE = 10;

/** The user's imported tournaments with how each went; running ones can be followed. */
export const TournamentsTable = () => {
	const [page, setPage] = useState(1);
	const { data, isPending, isFetching } = useTournaments({ page, pageSize: PAGE_SIZE });
	const action = useTournamentAction();
	const pendingId = action.isPending ? (action.variables?.tournamentId ?? null) : null;

	const onSync = useCallback(
		(tournament: Tournament) =>
			action.mutate(
				{ tournamentId: tournament.id, action: 'sync' },
				{ onSuccess: () => toast.success(`Importing new rounds of ${tournament.name}`) }
			),
		[action]
	);
	const onFollow = useCallback(
		(tournament: Tournament, follow: boolean) =>
			action.mutate(
				{ tournamentId: tournament.id, action: follow ? 'follow' : 'unfollow' },
				{
					onSuccess: () =>
						toast.success(
							follow
								? `Following ${tournament.name}: new rounds come in every 3 minutes`
								: `Stopped following ${tournament.name}`
						),
				}
			),
		[action]
	);
	const columns = useTournamentColumns({ pendingId, onSync, onFollow });

	return (
		<Card>
			<CardHeader className='justify-between gap-4'>
				<span className='flex flex-col gap-1'>
					<CardTitle>your tournaments</CardTitle>
					<CardDescription>
						Their rounds are matches of the team you played, in its games, matches and statistics.
					</CardDescription>
				</span>
				{isFetching && <Spinner />}
			</CardHeader>
			<DataTable
				columns={columns}
				data={data?.items ?? []}
				getRowId={(row) => row.id}
				isLoading={isPending}
				emptyMessage='No tournaments yet: import one above, or pick one of Limitless’s below'
				pagination={
					data
						? { page: data.page, pageSize: data.pageSize, total: data.total, onPageChange: setPage }
						: undefined
				}
			/>
		</Card>
	);
};
