'use client';

import { MAX_PAGE_SIZE, type StatsMon } from '@focus-sash/contracts';
import {
	useDeletePlannedOpponent,
	usePlannedOpponents,
	useReorderPlannedOpponents,
	useTeam,
} from '@focus-sash/hooks';
import {
	Button,
	Card,
	CardDescription,
	CardHeader,
	CardTitle,
	MultiComboboxFormField,
	PokemonSprite,
	Spinner,
	ToggleGroupFormField,
	toast,
} from '@focus-sash/ui';
import { ChevronsDownUp, ChevronsUpDown, Plus } from 'lucide-react';
import Link from 'next/link';
import { useState } from 'react';
import { FromMatchDialog } from './FromMatchDialog';
import { FromTournamentDialog } from './FromTournamentDialog';
import { LeadGroups } from './LeadGroups';
import { PlannedOpponentCard } from './PlannedOpponentCard';
import { useCollapsedOpponents } from './useCollapsedOpponents';

const VIEW = { Teams: 'teams', Leads: 'leads' } as const;
type View = (typeof VIEW)[keyof typeof VIEW];

const VIEW_OPTIONS = [
	{ value: VIEW.Teams, label: 'Teams' },
	{ value: VIEW.Leads, label: 'By lead' },
];

/**
 * A team's matchup planner: the opposing teams it is prepared for, in the user's order, each with
 * its plans and the matches against it; filtered by Pokémon, or shown by the pair each plan leads
 * with.
 */
export const MatchupPlanner = ({ teamId }: { teamId: string }) => {
	const [species, setSpecies] = useState<string[]>([]);
	const [view, setView] = useState<View>(VIEW.Teams);
	const { data: team } = useTeam(teamId);
	const all = usePlannedOpponents({ teamId, page: 1, pageSize: MAX_PAGE_SIZE });
	const filtered = usePlannedOpponents({
		// Only asked for while filtering.
		teamId: species.length ? teamId : undefined,
		species,
		page: 1,
		pageSize: MAX_PAGE_SIZE,
	});
	const shown = species.length ? filtered : all;
	const items = shown.data?.items ?? [];
	const collapsed = useCollapsedOpponents(teamId);
	const reorder = useReorderPlannedOpponents();
	const deletePlanned = useDeletePlannedOpponent();

	const allItems = all.data?.items ?? [];
	// Reordering needs every team of the planner on screen.
	const reorderable =
		!species.length && all.data !== undefined && all.data.total === allItems.length;
	const move = (index: number, delta: number) => {
		const ids = allItems.map((item) => item.id);
		const [id] = ids.splice(index, 1);
		if (id) {
			ids.splice(index + delta, 0, id);
			reorder.mutate({ teamId, ids });
		}
	};
	const pokemon = [
		...new Map(
			allItems.flatMap((item) =>
				item.opponentTeam.map(({ mon }): [string, StatsMon] => [mon.speciesId, mon])
			)
		).values(),
	].sort((a, b) => a.name.localeCompare(b.name));
	const sprites = new Map(pokemon.map((mon) => [mon.speciesId, mon.spriteId]));

	return (
		<Card>
			<CardHeader className='flex-wrap justify-between gap-4'>
				<span className='flex flex-col gap-1'>
					<CardTitle>matchup planner</CardTitle>
					<CardDescription>
						The teams you expect to face: how you lead and what you keep in the back against each,
						and how the matches against them went.
					</CardDescription>
				</span>
				<span className='flex flex-wrap items-center gap-2'>
					{shown.isFetching && <Spinner />}
					<FromMatchDialog teamId={teamId} />
					<FromTournamentDialog teamId={teamId} formatId={team?.formatId} />
					<Button asChild variant='primary'>
						<Link href={`/teams/${teamId}/planner/new`}>
							<Plus aria-hidden />
							Add an opponent team
						</Link>
					</Button>
				</span>
			</CardHeader>

			{allItems.length > 0 && (
				<div className='mb-5 grid items-end gap-3 md:grid-cols-[minmax(0,1fr)_auto_auto]'>
					<MultiComboboxFormField
						name='plannerSpecies'
						label='Opponent team has'
						placeholder='Any Pokémon'
						options={pokemon.map((mon) => ({ value: mon.speciesId, label: mon.name }))}
						value={species}
						onChange={setSpecies}
						renderOption={(option) => {
							const spriteId = sprites.get(option.value);
							return (
								<span className='flex min-w-0 items-center gap-2'>
									{spriteId && <PokemonSprite spriteId={spriteId} name={option.label} size={24} />}
									{option.label}
								</span>
							);
						}}
						error={null}
					/>
					<ToggleGroupFormField<View>
						name='plannerView'
						label='Show'
						options={VIEW_OPTIONS}
						value={view}
						onChange={(value) => value && setView(value)}
						error={null}
					/>
					{view === VIEW.Teams && (
						// The fields keep room for a description under them; the buttons line up with
						// their boxes, not with that room.
						<span className='flex gap-1 md:mb-2'>
							<Button
								type='button'
								variant='ghost'
								onClick={() => collapsed.collapseAll(allItems.map((item) => item.id))}
							>
								<ChevronsDownUp aria-hidden />
								Collapse all
							</Button>
							<Button type='button' variant='ghost' onClick={collapsed.expandAll}>
								<ChevronsUpDown aria-hidden />
								Expand all
							</Button>
						</span>
					)}
				</div>
			)}

			{species.length > 0 && shown.data && (
				<p className='mb-3 text-sm text-muted'>
					{`Showing ${shown.data.total} of ${all.data?.total ?? 0} opponent teams. Clear the filter to reorder them.`}
				</p>
			)}

			{shown.isPending && <Spinner className='mx-auto size-6' />}
			{shown.data && view === VIEW.Teams && (
				<div className='flex flex-col gap-3'>
					{items.map((planned, index) => (
						<PlannedOpponentCard
							key={planned.id}
							planned={planned}
							expanded={collapsed.isExpanded(planned.id)}
							onToggle={() => collapsed.toggle(planned.id)}
							onMove={
								reorderable
									? {
											up: index > 0 ? () => move(index, -1) : null,
											down: index < items.length - 1 ? () => move(index, 1) : null,
										}
									: undefined
							}
							onDelete={async () => {
								await deletePlanned.mutateAsync(planned.id);
								toast.success(`${planned.name} deleted from the planner`);
							}}
						/>
					))}
				</div>
			)}
			{shown.data && view === VIEW.Leads && <LeadGroups items={items} />}
			{shown.data && !items.length && (
				<p className='rounded-xl border border-dashed border-border px-4 py-8 text-center text-sm text-muted'>
					{species.length
						? 'No opponent team has all of these Pokémon.'
						: 'No opponent teams yet: add the teams you expect to face, typed in, pasted, or taken from one of your matches or a tournament.'}
				</p>
			)}
		</Card>
	);
};
