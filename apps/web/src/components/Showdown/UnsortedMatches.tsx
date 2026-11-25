'use client';

import { TEAM_FIT, type TeamFit } from '@focus-sash/contracts';
import {
	useDebounceValue,
	useDeleteMatch,
	useKeepMatches,
	useMatches,
	useTeams,
} from '@focus-sash/hooks';
import {
	Card,
	CardDescription,
	CardHeader,
	CardTitle,
	InputFormField,
	Pager,
	SelectFormField,
	Spinner,
	toast,
} from '@focus-sash/ui';
import { ArrowLeft } from 'lucide-react';
import Link from 'next/link';
import { useSearchParams } from 'next/navigation';
import { useState } from 'react';
import { MatchCard } from '../Team/MatchCard';
import { MatchSelectionBar } from '../Team/MatchSelectionBar';
import { SelectPageCheckbox } from '../Team/SelectPageCheckbox';
import { SortMatchesCard } from './SortMatchesCard';

const PAGE_SIZE = 10;
const TYPING_DELAY_MS = 300;
const ALL = 'all';
const TEAMS = { page: 1, pageSize: 50, includeArchived: true } as const;
const OUTSIDE: TeamFit[] = [TEAM_FIT.OtherTeam, TEAM_FIT.None];

const FIT_OPTIONS = [
	{ value: ALL, label: 'Another team or none' },
	{ value: TEAM_FIT.None, label: 'None of your teams' },
	{ value: TEAM_FIT.OtherTeam, label: 'Another of your teams' },
];

/** The `?fit=` of a link (e.g. from sorting imported games), when it is a fit outside the team. */
const fitFromSearch = (value: string | null) =>
	OUTSIDE.find((fit) => fit === value) ?? (ALL as typeof ALL);

/**
 * Imported matches whose six in team preview is not the six of the team they are filed under,
 * from every team: the place to move them to the team that played them or delete them.
 */
export const UnsortedMatches = () => {
	const searchParams = useSearchParams();
	const [fit, setFit] = useState<TeamFit | typeof ALL>(fitFromSearch(searchParams.get('fit')));
	const [teamId, setTeamId] = useState(searchParams.get('teamId') ?? ALL);
	const [opponent, setOpponent] = useState('');
	const typedOpponent = useDebounceValue(opponent, TYPING_DELAY_MS);
	const [page, setPage] = useState(1);
	const { data: teams } = useTeams(TEAMS);
	const { data, isPending, isFetching } = useMatches({
		fit: fit === ALL ? OUTSIDE : [fit],
		teamId: teamId === ALL ? undefined : teamId,
		opponent: typedOpponent.trim() || undefined,
		page,
		pageSize: PAGE_SIZE,
	});
	/** Selected matches with their format: moving needs a team of that format. */
	const [selected, setSelected] = useState<Map<string, string>>(new Map());
	const deleteMatch = useDeleteMatch();
	const keepMatches = useKeepMatches();
	const keep = (matchId: string, filedUnder: string) => {
		keepMatches.mutate(
			{ matchIds: [matchId] },
			{
				onSuccess: () => {
					setSelected((current) => {
						const next = new Map(current);
						next.delete(matchId);
						return next;
					});
					toast.success(`Kept in ${filedUnder}`);
				},
			}
		);
	};
	const remove = async (matchId: string) => {
		await deleteMatch.mutateAsync(matchId);
		setSelected((current) => {
			const next = new Map(current);
			next.delete(matchId);
			return next;
		});
		toast.success('Match deleted');
	};
	const toggle = (matchId: string, formatId: string) =>
		setSelected((current) => {
			const next = new Map(current);
			if (!next.delete(matchId)) {
				next.set(matchId, formatId);
			}
			return next;
		});
	const formats = new Set(selected.values());
	const teamName = (id: string) => teams?.items.find((team) => team.id === id)?.name ?? 'a team';
	const teamOptions = [
		{ value: ALL, label: 'Every team' },
		...(teams?.items ?? []).map((team) => ({ value: team.id, label: team.name })),
	];
	const filtered =
		<T,>(set: (value: T) => void) =>
		(value: T) => {
			set(value);
			setPage(1);
		};

	return (
		<div className='flex flex-col gap-8'>
			<Link
				href='/import'
				className='inline-flex items-center gap-1.5 self-start text-sm text-muted hover:text-foreground'
			>
				<ArrowLeft aria-hidden className='size-4' />
				Import
			</Link>
			<SortMatchesCard />
			<Card>
				<CardHeader className='justify-between gap-4'>
					<span className='flex flex-col gap-1'>
						<CardTitle>matches outside their team</CardTitle>
						<CardDescription>
							Imported matches whose six in team preview is not the six of the team they are filed
							under. They are left out of that team&apos;s games and statistics: keep each in its
							team (e.g. games of an earlier version of it), move it to the team you played, or
							delete it if it came from a wrong import.
						</CardDescription>
					</span>
					{isFetching && <Spinner />}
				</CardHeader>
				<div className='grid items-end gap-3 sm:grid-cols-3'>
					<SelectFormField
						name='fit'
						label='Your six fits'
						options={FIT_OPTIONS}
						resetValue={ALL}
						value={fit}
						onChange={filtered((value: string) =>
							setFit(OUTSIDE.find((candidate) => candidate === value) ?? ALL)
						)}
						error={null}
					/>
					<SelectFormField
						name='teamId'
						label='Filed under'
						options={teamOptions}
						resetValue={ALL}
						value={teamId}
						onChange={filtered(setTeamId)}
						error={null}
					/>
					<InputFormField
						name='opponent'
						label='Opponent'
						placeholder='Name'
						value={opponent}
						onChange={filtered(setOpponent)}
						error={null}
					/>
				</div>
				<div className='mt-5 flex flex-col gap-3'>
					{selected.size > 0 && (
						<MatchSelectionBar
							formatId={formats.size === 1 ? [...formats][0] : null}
							matchIds={[...selected.keys()]}
							label={`${selected.size} selected`}
							keepable
							onDone={() => setSelected(new Map())}
						/>
					)}
					{data && data.items.length > 0 && (
						<SelectPageCheckbox
							checked={data.items.every((match) => selected.has(match.id))}
							onChange={() =>
								setSelected((current) => {
									const next = new Map(current);
									if (data.items.every((match) => current.has(match.id))) {
										data.items.forEach((match) => next.delete(match.id));
									} else {
										data.items.forEach((match) => next.set(match.id, match.formatId));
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
							filedUnder={{ id: match.teamId, name: teamName(match.teamId) }}
							selected={selected.has(match.id)}
							onToggle={() => toggle(match.id, match.formatId)}
							onDelete={() => remove(match.id)}
							onKeep={() => keep(match.id, teamName(match.teamId))}
						/>
					))}
					{data && !data.items.length && (
						<p className='py-6 text-center text-sm text-muted'>
							Every imported match is in the team whose six it shows.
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
		</div>
	);
};
