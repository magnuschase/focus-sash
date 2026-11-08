'use client';

import { useDeleteGame, useGames, useReviewGame, useTeam } from '@focus-sash/hooks';
import {
	Card,
	CardDescription,
	CardHeader,
	CardTitle,
	Pager,
	Spinner,
	toast,
	ToggleGroup,
	ToggleGroupItem,
} from '@focus-sash/ui';
import { usePathname, useRouter, useSearchParams } from 'next/navigation';
import { useState } from 'react';
import { formatGameCount } from '@/lib/formatGameCount';
import { ActiveFilter } from './ActiveFilter';
import { GameCard } from './GameCard';
import { GameFilters } from './GameFilters';
import { MatchSelectionBar } from './MatchSelectionBar';
import { NO_GAME_FILTERS } from './noGameFilters';
import { SelectPageCheckbox } from './SelectPageCheckbox';
import { useGameFilterQuery } from './useGameFilterQuery';

const PAGE_SIZE = 20;

/** Every game, those still to go through, or those gone through. */
const REVIEW = { All: 'all', ToReview: 'toReview', Reviewed: 'reviewed' } as const;
type Review = (typeof REVIEW)[keyof typeof REVIEW];

/** Game by game: every game of the team from every source, newest first. */
export const GamesTab = ({ teamId }: { teamId: string }) => {
	const router = useRouter();
	const pathname = usePathname();
	const searchParams = useSearchParams();
	// The moves tab links here with a move (?move=Snarl) or the moves off the paste (?offPaste=true).
	const move = searchParams.get('move')?.trim() || undefined;
	const offPaste = searchParams.get('offPaste') === 'true' || undefined;
	const [filters, setFilters] = useState(NO_GAME_FILTERS);
	const [review, setReview] = useState<Review>(REVIEW.All);
	const reviewed = review === REVIEW.All ? undefined : review === REVIEW.Reviewed;
	const reviewGame = useReviewGame();
	const [page, setPage] = useState(1);
	const { data: team } = useTeam(teamId);
	const filterQuery = useGameFilterQuery(filters);
	const filtered =
		Boolean(move || offPaste) ||
		reviewed !== undefined ||
		Object.values(filterQuery).some((value) => value !== undefined);
	const removeLinkFilter = (param: 'move' | 'offPaste') => {
		const params = new URLSearchParams(searchParams);
		params.delete(param);
		const rest = params.toString();
		router.replace(rest ? `${pathname}?${rest}` : pathname, { scroll: false });
		setPage(1);
	};
	/** Selected games, with the match each belongs to: moving and deleting work on whole matches. */
	const [selected, setSelected] = useState<Map<string, string>>(new Map());
	const toggle = (gameId: string, matchId: string) =>
		setSelected((current) => {
			const next = new Map(current);
			if (!next.delete(gameId)) {
				next.set(gameId, matchId);
			}
			return next;
		});
	const selectedMatchIds = [...new Set(selected.values())];
	const deleteGame = useDeleteGame();
	const remove = async (gameId: string) => {
		await deleteGame.mutateAsync(gameId);
		setSelected((current) => {
			const next = new Map(current);
			next.delete(gameId);
			return next;
		});
		toast.success('Game deleted');
	};
	const { data, isPending, isFetching } = useGames({
		teamId,
		...filterQuery,
		move,
		offPaste,
		reviewed,
		page,
		pageSize: PAGE_SIZE,
	});

	return (
		<Card>
			<CardHeader className='justify-between'>
				<span className='flex flex-col gap-1'>
					<CardTitle>games</CardTitle>
					<CardDescription>
						{data ? `${formatGameCount(data.total)}, newest first` : 'Every game, newest first'}
					</CardDescription>
				</span>
				<span className='flex items-center gap-3'>
					{isFetching && <Spinner />}
					<ToggleGroup
						type='single'
						variant='outline'
						size='sm'
						aria-label='Games to show'
						value={review}
						onValueChange={(value) => {
							if (value) {
								setReview(value as Review);
								setPage(1);
							}
						}}
					>
						<ToggleGroupItem value={REVIEW.All}>all</ToggleGroupItem>
						<ToggleGroupItem value={REVIEW.ToReview}>to review</ToggleGroupItem>
						<ToggleGroupItem value={REVIEW.Reviewed}>reviewed</ToggleGroupItem>
					</ToggleGroup>
				</span>
			</CardHeader>
			<GameFilters
				formatId={team?.formatId}
				values={filters}
				onChange={(values) => {
					setFilters(values);
					setPage(1);
				}}
			/>
			{(move || offPaste) && (
				<div className='mt-3 flex flex-wrap gap-2'>
					{move && (
						<ActiveFilter label={`Used ${move}`} onRemove={() => removeLinkFilter('move')} />
					)}
					{offPaste && (
						<ActiveFilter
							label='Used moves not in the paste'
							onRemove={() => removeLinkFilter('offPaste')}
						/>
					)}
				</div>
			)}
			<div className='mt-5 flex flex-col gap-3'>
				{selected.size > 0 && (
					<MatchSelectionBar
						formatId={team?.formatId}
						excludeTeamId={teamId}
						matchIds={selectedMatchIds}
						label={`${selected.size} game${selected.size === 1 ? '' : 's'} selected: moving or deleting works on their ${selectedMatchIds.length} match${selectedMatchIds.length === 1 ? '' : 'es'}`}
						onDone={() => setSelected(new Map())}
					/>
				)}
				{data && data.items.length > 0 && (
					<SelectPageCheckbox
						checked={data.items.every((game) => selected.has(game.id))}
						onChange={() =>
							setSelected((current) => {
								const next = new Map(current);
								if (data.items.every((game) => current.has(game.id))) {
									data.items.forEach((game) => next.delete(game.id));
								} else {
									data.items.forEach((game) => next.set(game.id, game.matchId));
								}
								return next;
							})
						}
					/>
				)}
				{isPending && <Spinner className='mx-auto size-6' />}
				{data?.items.map((game) => (
					<GameCard
						key={game.id}
						game={game}
						selected={selected.has(game.id)}
						onToggle={() => toggle(game.id, game.matchId)}
						onDelete={() => remove(game.id)}
						onReview={(mark) => reviewGame.mutate({ gameId: game.id, reviewed: mark })}
					/>
				))}
				{data && !data.items.length && (
					<p className='py-6 text-center text-sm text-muted'>
						{filtered
							? 'No games for these filters.'
							: 'No games yet — import replays or add a match.'}
					</p>
				)}
				{data && data.total > PAGE_SIZE && (
					<Pager
						page={data.page}
						pageSize={data.pageSize}
						total={data.total}
						onPageChange={setPage}
					/>
				)}
			</div>
		</Card>
	);
};
