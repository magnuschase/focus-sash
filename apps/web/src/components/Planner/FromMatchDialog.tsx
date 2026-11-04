'use client';

import { useDebounceValue, useMatches } from '@focus-sash/hooks';
import {
	Button,
	Dialog,
	DialogContent,
	DialogDescription,
	DialogHeader,
	DialogTitle,
	DialogTrigger,
	InputFormField,
	Pager,
	Spinner,
} from '@focus-sash/ui';
import { History } from 'lucide-react';
import Link from 'next/link';
import { useState } from 'react';
import { formatPlayedAt } from '@/lib/formatPlayedAt';
import { MonSprites } from '../Team/MonSprites';

const PAGE_SIZE = 8;
const TYPING_DELAY_MS = 300;

/** Picks one of the team's matches whose opponent team starts a new entry of the planner. */
export const FromMatchDialog = ({ teamId }: { teamId: string }) => {
	const [open, setOpen] = useState(false);
	const [opponent, setOpponent] = useState('');
	const typed = useDebounceValue(opponent, TYPING_DELAY_MS);
	const [page, setPage] = useState(1);
	const { data, isPending } = useMatches({
		teamId,
		opponent: typed.trim() || undefined,
		page,
		pageSize: PAGE_SIZE,
	});

	return (
		<Dialog open={open} onOpenChange={setOpen}>
			<DialogTrigger asChild>
				<Button variant='outline'>
					<History aria-hidden />
					From a match
				</Button>
			</DialogTrigger>
			<DialogContent className='sm:max-w-xl'>
				<DialogHeader>
					<DialogTitle>Take a team from a match</DialogTitle>
					<DialogDescription>
						Pick a match of this team: its opponent team, with the sets you know, starts a new entry
						of the planner.
					</DialogDescription>
				</DialogHeader>
				<InputFormField
					name='fromMatchOpponent'
					label='Opponent'
					placeholder='Name'
					value={opponent}
					onChange={(value) => {
						setOpponent(value);
						setPage(1);
					}}
					error={null}
				/>
				{isPending && <Spinner className='mx-auto size-6' />}
				<ul className='flex flex-col gap-1.5'>
					{data?.items.map((match) => (
						<li key={match.id}>
							{match.opponentSix.length ? (
								<Link
									href={`/teams/${teamId}/planner/new?fromMatch=${match.id}`}
									onClick={() => setOpen(false)}
									className='flex flex-wrap items-center gap-x-3 gap-y-1 rounded-lg border border-border/70 px-3 py-2 text-sm hover:border-accent/60'
								>
									<span className='min-w-0 flex-1 truncate'>{`vs ${match.opponentName}`}</span>
									<span className='text-xs text-muted'>{formatPlayedAt(match.playedAt)}</span>
									<MonSprites mons={match.opponentSix} size={24} />
								</Link>
							) : (
								<span className='flex flex-wrap items-center gap-x-3 rounded-lg border border-dashed border-border px-3 py-2 text-sm text-subtle'>
									<span className='min-w-0 flex-1 truncate'>{`vs ${match.opponentName}`}</span>
									<span className='text-xs'>no opponent team noted</span>
								</span>
							)}
						</li>
					))}
				</ul>
				{data && !data.items.length && (
					<p className='py-4 text-center text-sm text-muted'>No matches of this team found.</p>
				)}
				{data && data.total > PAGE_SIZE && (
					<Pager
						page={data.page}
						pageSize={data.pageSize}
						total={data.total}
						onPageChange={setPage}
					/>
				)}
			</DialogContent>
		</Dialog>
	);
};
