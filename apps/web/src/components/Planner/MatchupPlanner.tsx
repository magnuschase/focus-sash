'use client';

import { MAX_PAGE_SIZE, type PlannedOpponent, type StatsMon } from '@focus-sash/contracts';
import {
	useDeletePlannedOpponent,
	usePlannedOpponents,
	useReorderPlannedOpponents,
} from '@focus-sash/hooks';
import {
	Button,
	Card,
	CardDescription,
	CardHeader,
	CardTitle,
	FormFieldWrapper,
	MultiCombobox,
	MultiComboboxFormField,
	PokemonSprite,
	Spinner,
	ToggleGroupFormField,
	toast,
} from '@focus-sash/ui';
import { ChevronsDownUp, ChevronsUpDown, Plus } from 'lucide-react';
import Link from 'next/link';
import { useState } from 'react';
import { ColorDot } from '../Palette/ColorDot';
import { FromMatchDialog } from './FromMatchDialog';
import { FromPastesDialog } from './FromPastesDialog';
import { FromTournamentDialog } from './FromTournamentDialog';
import { LeadGroups } from './LeadGroups';
import { PlannedOpponentCard } from './PlannedOpponentCard';
import { PLANNER_VIEW, type PlannerView } from './PlannerView.enum';
import { TeamPlans } from './TeamPlans';
import { useCollapsedOpponents } from './useCollapsedOpponents';
import { usePlannerView } from './usePlannerView';

const VIEW_OPTIONS = [
	{ value: PLANNER_VIEW.Teams, label: 'Teams' },
	{ value: PLANNER_VIEW.Plans, label: 'Gameplans' },
	{ value: PLANNER_VIEW.Leads, label: 'By lead' },
];

type Tag = PlannedOpponent['archetypes'][number];

/**
 * A team's matchup planner: the opposing teams it is prepared for, in the user's order, each with
 * its plans and the matches against it; filtered by Pokémon and tags, shown with their plans on
 * show, or by the pair each plan leads with.
 */
export const MatchupPlanner = ({ teamId }: { teamId: string }) => {
	const [species, setSpecies] = useState<string[]>([]);
	const [tagIds, setTagIds] = useState<string[]>([]);
	const [view, setView] = usePlannerView();
	const all = usePlannedOpponents({ teamId, page: 1, pageSize: MAX_PAGE_SIZE });
	const filtered = usePlannedOpponents({
		// Only asked for while filtering.
		teamId: species.length ? teamId : undefined,
		species,
		page: 1,
		pageSize: MAX_PAGE_SIZE,
	});
	const shown = species.length ? filtered : all;
	// Tags are worked out when the planner is read, so they filter what it holds: any of them.
	const items = (shown.data?.items ?? []).filter(
		(item) => !tagIds.length || item.archetypes.some((tag) => tagIds.includes(tag.id))
	);
	const filtering = species.length > 0 || tagIds.length > 0;
	const collapsed = useCollapsedOpponents(teamId);
	const reorder = useReorderPlannedOpponents();
	const deletePlanned = useDeletePlannedOpponent();

	const allItems = all.data?.items ?? [];
	// Reordering needs every team of the planner on screen.
	const reorderable = !filtering && all.data !== undefined && all.data.total === allItems.length;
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
	const tags = [
		...new Map(
			allItems.flatMap((item) => item.archetypes.map((tag): [string, Tag] => [tag.id, tag]))
		).values(),
	].sort((a, b) => a.name.localeCompare(b.name));
	const tagColors = new Map(tags.map((tag) => [tag.id, tag.color]));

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
					<FromTournamentDialog teamId={teamId} />
					<FromPastesDialog teamId={teamId} />
					<Button asChild variant='primary'>
						<Link href={`/teams/${teamId}/planner/new`}>
							<Plus aria-hidden />
							Add an opponent team
						</Link>
					</Button>
				</span>
			</CardHeader>

			{allItems.length > 0 && (
				<div className='mb-3 grid items-end gap-3 md:grid-cols-2 xl:grid-cols-[minmax(0,1fr)_minmax(0,1fr)_auto]'>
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
					<FormFieldWrapper name='plannerTags' label='Tags' error={null}>
						<MultiCombobox
							id='plannerTags'
							placeholder='Any tag'
							searchPlaceholder='Search tags…'
							emptyLabel='No opponent team has tags'
							options={tags.map((tag) => ({ value: tag.id, label: tag.name }))}
							renderOption={(option) => (
								<span className='flex min-w-0 items-center gap-2'>
									<ColorDot color={tagColors.get(option.value) ?? null} />
									{option.label}
								</span>
							)}
							// One line, however many are picked: a team with any of them is shown.
							renderValue={(selected) => (
								<>
									{selected.map((option) => (
										<ColorDot key={option.value} color={tagColors.get(option.value) ?? null} />
									))}
									<span className='truncate'>
										{selected.map((option) => option.label).join(' or ')}
									</span>
								</>
							)}
							value={tagIds}
							onChange={setTagIds}
						/>
					</FormFieldWrapper>
					<ToggleGroupFormField<PlannerView>
						name='plannerView'
						label='Show'
						options={VIEW_OPTIONS}
						value={view}
						onChange={(value) => value && setView(value)}
						error={null}
					/>
				</div>
			)}
			{allItems.length > 0 && (
				// Under the filters and as tall in every view, so switching views moves nothing.
				<div className='mb-3 flex min-h-9 flex-wrap items-center justify-between gap-x-4 gap-y-1'>
					<p className='text-sm text-muted'>
						{filtering && shown.data
							? `Showing ${items.length} of ${all.data?.total ?? 0} opponent teams. Clear the filters to reorder them.`
							: null}
					</p>
					{view === PLANNER_VIEW.Teams && (
						<span className='flex gap-1'>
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

			{shown.isPending && <Spinner className='mx-auto size-6' />}
			{shown.data && view === PLANNER_VIEW.Teams && (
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
			{shown.data && view === PLANNER_VIEW.Plans && <TeamPlans items={items} />}
			{shown.data && view === PLANNER_VIEW.Leads && <LeadGroups items={items} />}
			{shown.data && !items.length && (
				<p className='rounded-xl border border-dashed border-border px-4 py-8 text-center text-sm text-muted'>
					{filtering
						? 'No opponent team fits these filters.'
						: 'No opponent teams yet: add the teams you expect to face, typed in, pasted, or taken from one of your matches or a tournament.'}
				</p>
			)}
		</Card>
	);
};
