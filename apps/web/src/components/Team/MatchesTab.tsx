'use client';

import { useDeleteMatch, useMatches, useTeam, useTeamOverview } from '@focus-sash/hooks';
import {
	Button,
	Card,
	CardDescription,
	CardHeader,
	CardTitle,
	Pager,
	Spinner,
	toast,
} from '@focus-sash/ui';
import { NotebookPen } from 'lucide-react';
import { useState } from 'react';
import { formatPercent } from '@/lib/formatPercent';
import { MatchNotebookDialog } from '../Notebook/MatchNotebookDialog';
import { GameFilters, type IGameFilterValues } from './GameFilters';
import { MatchCard } from './MatchCard';
import { MatchSelectionBar } from './MatchSelectionBar';
import { SelectPageCheckbox } from './SelectPageCheckbox';
import { StatTile } from './StatTile';
import { useGameFilterQuery } from './useGameFilterQuery';

const PAGE_SIZE = 10;
const NO_FILTERS: IGameFilterValues = {
	result: null,
	source: null,
	opponentPokemon: '',
	opponent: '',
};

/** Match by match: the record over Bo3 sets and Bo1 games, then every match, newest first. */
export const MatchesTab = ({ teamId }: { teamId: string }) => {
	const [filters, setFilters] = useState<IGameFilterValues>(NO_FILTERS);
	const [page, setPage] = useState(1);
	const query = useGameFilterQuery(filters);
	const { data: team } = useTeam(teamId);
	const { data: overview } = useTeamOverview({ teamId });
	const { data, isPending, isFetching } = useMatches({
		teamId,
		...query,
		page,
		pageSize: PAGE_SIZE,
	});
	const sets = overview?.bo3Sets;
	const bo1 = overview?.bo1Games;
	const unfinished = overview?.unfinishedSets ?? 0;
	const [selected, setSelected] = useState<Set<string>>(new Set());
	const deleteMatch = useDeleteMatch();
	const remove = async (matchId: string) => {
		await deleteMatch.mutateAsync(matchId);
		setSelected((current) => {
			const next = new Set(current);
			next.delete(matchId);
			return next;
		});
		toast.success('Match deleted');
	};
	const toggle = (matchId: string) =>
		setSelected((current) => {
			const next = new Set(current);
			if (!next.delete(matchId)) {
				next.add(matchId);
			}
			return next;
		});

	return (
		<div className='flex flex-col gap-6'>
			{/* Bo3 sets and Bo1 games apart: a set and a single game are not the same kind of win. */}
			<div className='grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-5'>
				<StatTile
					label='Bo3 sets'
					value={sets ? String(sets.games + unfinished) : '—'}
					detail={unfinished ? `${unfinished} not finished` : undefined}
				/>
				<StatTile label='Sets won' value={sets ? String(sets.wins) : '—'} tone='success' />
				<StatTile label='Sets lost' value={sets ? String(sets.losses) : '—'} tone='danger' />
				<StatTile
					label='Set win rate'
					value={formatPercent(sets?.winPct ?? null)}
					detail={unfinished ? `over ${sets?.games ?? 0} finished sets` : undefined}
				/>
				<StatTile
					label='Bo1 games'
					value={bo1?.games ? `${bo1.wins}W–${bo1.losses}L` : '—'}
					detail={bo1?.games ? `${formatPercent(bo1.winPct)} win rate` : 'none yet'}
				/>
			</div>
			<Card>
				<CardHeader className='justify-between'>
					<span className='flex flex-col gap-1'>
						<CardTitle>matches</CardTitle>
						<CardDescription>
							Bo3 sets and Bo1 games from every source, newest first.
						</CardDescription>
					</span>
					<span className='flex items-center gap-3'>
						{isFetching && <Spinner />}
						<MatchNotebookDialog teamId={teamId}>
							<Button size='sm' variant='primary'>
								<NotebookPen aria-hidden />
								Note a match
							</Button>
						</MatchNotebookDialog>
					</span>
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
							matchIds={[...selected]}
							label={`${selected.size} selected`}
							onDone={() => setSelected(new Set())}
						/>
					)}
					{data && data.items.length > 0 && (
						<SelectPageCheckbox
							checked={data.items.every((match) => selected.has(match.id))}
							onChange={() =>
								setSelected((current) => {
									const next = new Set(current);
									if (data.items.every((match) => current.has(match.id))) {
										data.items.forEach((match) => next.delete(match.id));
									} else {
										data.items.forEach((match) => next.add(match.id));
									}
									return next;
								})
							}
						/>
					)}
					{isPending && <Spinner className='mx-auto size-6' />}
					{data?.items.map((match) => (
						<MatchCard
							key={match.id}
							match={match}
							selected={selected.has(match.id)}
							onToggle={() => toggle(match.id)}
							onDelete={() => remove(match.id)}
						/>
					))}
					{data && !data.items.length && (
						<p className='py-6 text-center text-sm text-muted'>No matches here yet.</p>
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
		</div>
	);
};
