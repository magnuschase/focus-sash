'use client';

import type { SortMatchesResult } from '@focus-sash/contracts';
import { useSortMatches, useTeams } from '@focus-sash/hooks';
import { Button, Card, CardDescription, CardHeader, CardTitle, Spinner } from '@focus-sash/ui';
import Link from 'next/link';
import { useState } from 'react';

const TEAMS = { page: 1, pageSize: 50, includeArchived: true } as const;

const matchCount = (count: number) => `${count} match${count === 1 ? '' : 'es'}`;

/**
 * Repairs how imported games are filed: merges Bo3 sets split over several matches and moves every
 * match to the team whose six it shows, then says where the matches that fit no team are.
 */
export const SortMatchesCard = ({ reviewLink = false }: { reviewLink?: boolean }) => {
	const sort = useSortMatches();
	const { data: teams } = useTeams(TEAMS);
	const [result, setResult] = useState<SortMatchesResult | null>(null);
	const teamName = (teamId: string) =>
		teams?.items.find((team) => team.id === teamId)?.name ?? 'a team';

	return (
		<Card>
			<CardHeader className='justify-between gap-4'>
				<span className='flex flex-col gap-1'>
					<CardTitle>sort imported games</CardTitle>
					<CardDescription>
						Puts Bo3 sets that were split over several matches back together and moves every
						imported match to the team whose six it shows in team preview. Matches that fit none of
						your teams stay where they are, left out of that team until you keep, move or delete
						them.
					</CardDescription>
				</span>
				<Button
					variant='secondary'
					className='shrink-0'
					disabled={sort.isPending}
					onClick={() => {
						sort.mutate(undefined, { onSuccess: setResult });
					}}
				>
					{sort.isPending && <Spinner />}
					Sort into teams
				</Button>
			</CardHeader>
			{reviewLink && (
				<p className='text-sm'>
					<Link href='/import/unsorted' className='text-link hover:underline'>
						Review the matches outside their team →
					</Link>
				</p>
			)}
			{result && (
				<div role='status' className='mt-3 flex flex-col gap-2 text-sm'>
					<p>
						{[
							result.merged
								? `Put ${result.merged} split Bo3 set${result.merged === 1 ? '' : 's'} back together`
								: 'No split Bo3 sets',
							result.moved
								? `moved ${matchCount(result.moved)} to their team`
								: 'every match was already in its team',
						].join('; ')}
						.
					</p>
					{result.unmatched > 0 && (
						<p className='text-muted'>
							{`${matchCount(result.unmatched)} fit none of your teams: `}
							{result.unmatchedByTeam.map(({ teamId, matches }, index) => (
								<span key={teamId}>
									{index > 0 && ', '}
									<Link
										href={`/import/unsorted?teamId=${teamId}&fit=NONE`}
										className='text-link hover:underline'
									>
										{`${teamName(teamId)} (${matches})`}
									</Link>
								</span>
							))}
						</p>
					)}
				</div>
			)}
		</Card>
	);
};
