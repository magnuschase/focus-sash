'use client';

import type { RefileImportedMatchesResult } from '@focus-sash/contracts';
import { useRefileImportedMatches } from '@focus-sash/hooks';
import {
	Button,
	Card,
	CardDescription,
	CardHeader,
	CardTitle,
	Spinner,
	toast,
} from '@focus-sash/ui';

const plural = (count: number, word: string) => `${count} ${word}${count === 1 ? '' : 'es'}`;

const describeResult = ({ moved, unmatched }: RefileImportedMatchesResult) =>
	[
		moved ? `Moved ${plural(moved, 'match')} to their team` : 'Every match was already in its team',
		unmatched && `${plural(unmatched, 'match')} fit none of your teams`,
	]
		.filter(Boolean)
		.join('. ');

/** Moves games imported into the wrong team (before replays were matched to teams) where they belong. */
export const RefileImportsCard = () => {
	const refile = useRefileImportedMatches();

	return (
		<Card>
			<CardHeader className='justify-between gap-4'>
				<span className='flex flex-col gap-1'>
					<CardTitle>sort imported games</CardTitle>
					<CardDescription>
						Moves every imported match to the team whose six it shows in team preview, e.g. after an
						import put all of a name&apos;s replays under one team. Matches that fit none of your
						teams stay where they are.
					</CardDescription>
				</span>
				<Button
					variant='secondary'
					className='shrink-0'
					disabled={refile.isPending}
					onClick={() => {
						refile.mutate(undefined, {
							onSuccess: (result) => toast.success(describeResult(result)),
						});
					}}
				>
					{refile.isPending && <Spinner />}
					Sort into teams
				</Button>
			</CardHeader>
		</Card>
	);
};
