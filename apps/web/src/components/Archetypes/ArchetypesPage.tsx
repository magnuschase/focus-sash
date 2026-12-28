'use client';

import { USER_ROLE, type Archetype, type ArchetypeSuggestion } from '@focus-sash/contracts';
import { useArchetypes, useDeleteArchetype, useFormats, useMe } from '@focus-sash/hooks';
import {
	Button,
	Card,
	CardDescription,
	CardHeader,
	CardTitle,
	cn,
	SelectFormField,
	Spinner,
	toast,
} from '@focus-sash/ui';
import { Pencil, Plus } from 'lucide-react';
import { useState } from 'react';
import { describeTaggedMatches } from '@/lib/describeTaggedMatches';
import { formatLabelOf, toFormatOptions } from '@/lib/formats';
import { ColorDot } from '../Palette/ColorDot';
import { InlineDeleteButton } from '../Team/InlineDeleteButton';
import { MonSprites } from '../Team/MonSprites';
import { ArchetypeForm } from './ArchetypeForm';
import { ArchetypeSuggestions } from './ArchetypeSuggestions';

const PAGE = { page: 1, pageSize: 100 } as const;
const EVERY_FORMAT = 'all';
const NEW = 'new';

/**
 * One archetype: the regulations it applies to, its rows of Pokémon with their weights, the threshold
 * and the matches it tags.
 */
const ArchetypeSummary = ({
	archetype,
	appliesTo,
	tagged,
	editable,
	onEdit,
	onDelete,
}: {
	archetype: Archetype;
	/** The regulations it applies to, as shown. */
	appliesTo: string;
	/** How many matches it tags, as shown. */
	tagged: string;
	editable: boolean;
	onEdit: () => void;
	onDelete: () => Promise<unknown>;
}) => (
	<article className='flex flex-col gap-3 rounded-xl border border-border/70 bg-background/60 p-4'>
		<header className='flex flex-wrap items-center justify-between gap-3'>
			<span className='flex flex-wrap items-center gap-3'>
				<span className='flex items-center gap-2 font-heading text-lg'>
					<ColorDot color={archetype.color} className='size-3' />
					{archetype.name}
				</span>
				{archetype.preset && (
					<span className='rounded bg-accent-muted px-1.5 py-0.5 font-mono text-[0.65rem] tracking-wider text-accent-soft uppercase'>
						preset
					</span>
				)}
				<span className='font-mono text-xs text-muted'>{appliesTo}</span>
			</span>
			<span className='flex items-center gap-2 text-xs text-muted'>
				{tagged}
				{editable && (
					<>
						<Button
							type='button'
							size='sm'
							variant='ghost'
							className='w-8 px-0'
							aria-label={`Edit ${archetype.name}`}
							onClick={onEdit}
						>
							<Pencil aria-hidden />
						</Button>
						<InlineDeleteButton
							label={`Delete ${archetype.name}`}
							confirmLabel='Delete?'
							onConfirm={onDelete}
						/>
					</>
				)}
			</span>
		</header>
		{archetype.description && <p className='text-sm text-muted'>{archetype.description}</p>}
		{archetype.groups.length > 0 && (
			<ul className='flex flex-wrap items-center gap-3'>
				{archetype.groups.map(({ pokemon, weight, required }) => (
					<li
						key={pokemon.map((mon) => mon.speciesId).join()}
						className={cn(
							'flex items-center gap-1',
							(pokemon.length > 1 || required) && 'rounded-lg border border-border/70 px-1.5'
						)}
						title={`${pokemon.map((mon) => mon.name).join(' or ')}: weighs ${weight}${required ? ', required' : ''}`}
					>
						<MonSprites mons={pokemon} size={32} />
						<span className='font-mono text-xs text-muted'>{`×${weight}`}</span>
						{required && (
							<span className='font-mono text-[0.65rem] tracking-wider text-accent-soft uppercase'>
								required
							</span>
						)}
					</li>
				))}
			</ul>
		)}
		<p className='text-xs text-subtle'>
			{archetype.tagThreshold === null
				? 'A tag given by hand: it tags no match by itself.'
				: `Tags an opponent team whose rows weigh ${archetype.tagThreshold} or more${archetype.groups.some((group) => group.required) ? ', with a Pokémon of every required row' : ''}.`}
		</p>
	</article>
);

/**
 * Archetypes: kinds of opposing team that matches are tagged with, the presets every user has and
 * the user's own, all of them or those that apply to one regulation. Editing one opens its form in
 * place.
 */
export const ArchetypesPage = () => {
	const { data: me } = useMe();
	/** The regulation whose archetypes are shown; all of them without one. */
	const [formatId, setFormatId] = useState<string>();
	const { data, isPending } = useArchetypes({ ...PAGE, formatId });
	const { data: formats = [] } = useFormats();
	const deleteArchetype = useDeleteArchetype();
	/** The archetype being edited, or `new` for one being added. */
	const [editing, setEditing] = useState<string | null>(null);
	/** A suggestion a new archetype starts from. */
	const [suggested, setSuggested] = useState<ArchetypeSuggestion | null>(null);
	const isAdmin = me?.role === USER_ROLE.Admin;
	const appliesTo = ({ formatIds }: Archetype) =>
		formatIds.length
			? `Only ${formatIds.map((id) => formatLabelOf(formats, id)).join(', ')}`
			: 'Every regulation';

	return (
		<Card>
			<CardHeader className='justify-between gap-4'>
				<span className='flex flex-col gap-1'>
					<CardTitle>archetypes</CardTitle>
					<CardDescription>
						Kinds of opposing team, told apart by the Pokémon they bring: a match is tagged with
						every archetype its opponent team fits. Each applies to every regulation unless you
						restrict it to some. Tags you type on a match show up here too, as tags given by hand.
					</CardDescription>
				</span>
				<Button
					variant='primary'
					size='sm'
					disabled={editing === NEW}
					onClick={() => setEditing(NEW)}
				>
					<Plus aria-hidden />
					Add an archetype
				</Button>
			</CardHeader>
			<div className='flex flex-col gap-3'>
				<span className='w-full sm:w-56'>
					<SelectFormField
						name='archetypesFormat'
						label='Regulation'
						options={[
							{ value: EVERY_FORMAT, label: 'All regulations' },
							...toFormatOptions(formats),
						]}
						resetValue={EVERY_FORMAT}
						value={formatId ?? EVERY_FORMAT}
						onChange={(value) => setFormatId(value === EVERY_FORMAT ? undefined : value)}
						error={null}
					/>
				</span>
				<ArchetypeSuggestions
					onPick={(picked) => {
						setSuggested(picked);
						setEditing(NEW);
					}}
				/>
				{editing === NEW && (
					<ArchetypeForm
						// A new suggestion starts the form over.
						key={suggested?.name ?? NEW}
						archetype={null}
						suggested={suggested ?? undefined}
						canAddPreset={isAdmin}
						onDone={() => {
							setEditing(null);
							setSuggested(null);
						}}
					/>
				)}
				{isPending && <Spinner className='mx-auto size-6' />}
				{data?.items.map((archetype) =>
					editing === archetype.id ? (
						<ArchetypeForm
							key={archetype.id}
							archetype={archetype}
							canAddPreset={isAdmin}
							onDone={() => setEditing(null)}
						/>
					) : (
						<ArchetypeSummary
							key={archetype.id}
							archetype={archetype}
							appliesTo={appliesTo(archetype)}
							tagged={describeTaggedMatches(archetype, formats, formatId)}
							editable={!archetype.preset || isAdmin}
							onEdit={() => setEditing(archetype.id)}
							onDelete={async () => {
								await deleteArchetype.mutateAsync(archetype.id);
								toast.success(`Deleted ${archetype.name}`);
							}}
						/>
					)
				)}
				{data && !data.items.length && editing !== NEW && (
					<p className='py-6 text-center text-sm text-muted'>
						{formatId
							? `No archetypes apply to ${formatLabelOf(formats, formatId)}.`
							: 'No archetypes yet. Add one, e.g. Sun: Charizard and Torkoal weighing 2, Venusaur 1.'}
					</p>
				)}
			</div>
		</Card>
	);
};
