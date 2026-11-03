'use client';

import { useMatches, useTeamOverview } from '@focus-sash/hooks';
import { Card, CardDescription, CardHeader, CardTitle, Pager, Spinner } from '@focus-sash/ui';
import { useSearchParams } from 'next/navigation';
import { useState } from 'react';
import { formatPercent } from '@/lib/formatPercent';
import { GameFilters, fitFromSearch, type IGameFilterValues } from './GameFilters';
import { MatchCard } from './MatchCard';
import { MatchSelectionBar } from './MatchSelectionBar';
import { SelectPageCheckbox } from './SelectPageCheckbox';
import { StatTile } from './StatTile';
import { useGameFilterQuery } from './useGameFilterQuery';

const PAGE_SIZE = 10;
const NO_FILTERS: IGameFilterValues = {
	result: null,
	source: null,
	fit: null,
	opponentPokemon: '',
	opponent: '',
};

/** Match by match: the record over matches, then every Bo3 set and Bo1 game, newest first. */
export const MatchesTab = ({ teamId }: { teamId: string }) => {
	const searchParams = useSearchParams();
	const [filters, setFilters] = useState<IGameFilterValues>({
		...NO_FILTERS,
		fit: fitFromSearch(searchParams.get('fit')),
	});
	const [page, setPage] = useState(1);
	const query = useGameFilterQuery(filters);
	const { data: overview } = useTeamOverview({ teamId });
	const { data, isPending, isFetching } = useMatches({
		teamId,
		...query,
		page,
		pageSize: PAGE_SIZE,
	});
	const record = overview?.matches;
	const [selected, setSelected] = useState<Set<string>>(new Set());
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
			<div className='grid gap-3 sm:grid-cols-4'>
				<StatTile label='Matches' value={record ? String(record.games) : '—'} />
				<StatTile label='Won' value={record ? String(record.wins) : '—'} tone='success' />
				<StatTile label='Lost' value={record ? String(record.losses) : '—'} tone='danger' />
				<StatTile label='Win rate' value={formatPercent(record?.winPct ?? null)} />
			</div>
			<Card>
				<CardHeader className='justify-between'>
					<span className='flex flex-col gap-1'>
						<CardTitle>matches</CardTitle>
						<CardDescription>
							Bo3 sets and Bo1 games from every source, newest first.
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
							teamId={teamId}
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
