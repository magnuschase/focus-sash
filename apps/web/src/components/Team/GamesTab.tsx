'use client';

import { useDeleteGame, useGames, useTeam } from '@focus-sash/hooks';
import {
	Card,
	CardDescription,
	CardHeader,
	CardTitle,
	Pager,
	Spinner,
	toast,
} from '@focus-sash/ui';
import { useSearchParams } from 'next/navigation';
import { useState } from 'react';
import { GameCard } from './GameCard';
import { MatchSelectionBar } from './MatchSelectionBar';
import { SelectPageCheckbox } from './SelectPageCheckbox';
import { GameFilters, type IGameFilterValues } from './GameFilters';
import { useGameFilterQuery } from './useGameFilterQuery';

const PAGE_SIZE = 20;
const NO_FILTERS: IGameFilterValues = {
	result: null,
	source: null,
	opponentPokemon: '',
	move: '',
	offPaste: false,
};

/** Game by game: every game of the team from every source, newest first. */
export const GamesTab = ({ teamId }: { teamId: string }) => {
	const searchParams = useSearchParams();
	// Links from other tabs pre-set filters, e.g. ?move=Snarl from move usage.
	const [filters, setFilters] = useState<IGameFilterValues>({
		...NO_FILTERS,
		move: searchParams.get('move') ?? '',
		offPaste: searchParams.get('offPaste') === 'true',
	});
	const [page, setPage] = useState(1);
	const { data: team } = useTeam(teamId);
	const {
		opponent: _opponent,
		archetypeId: _archetypeId,
		...filterQuery
	} = useGameFilterQuery(filters);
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
		page,
		pageSize: PAGE_SIZE,
	});

	return (
		<Card>
			<CardHeader className='justify-between'>
				<span className='flex flex-col gap-1'>
					<CardTitle>games</CardTitle>
					<CardDescription>
						{data ? `${data.total} games, newest first` : 'Every game, newest first'}
					</CardDescription>
				</span>
				{isFetching && <Spinner />}
			</CardHeader>
			<GameFilters
				values={filters}
				onChange={(values) => {
					setFilters(values);
					setPage(1);
				}}
			/>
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
					/>
				))}
				{data && !data.items.length && (
					<p className='py-6 text-center text-sm text-muted'>
						No games yet — import replays or add a match.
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
