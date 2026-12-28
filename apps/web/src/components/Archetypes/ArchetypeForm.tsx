'use client';

import {
	appliesToFormat,
	ARCHETYPE_MAX_GROUPS,
	ARCHETYPE_MAX_SPECIES,
	type Archetype,
	type ArchetypeSuggestion,
} from '@focus-sash/contracts';
import { useFormats, useSaveArchetype } from '@focus-sash/hooks';
import {
	Button,
	FieldError,
	InputFormFieldRHF,
	MonoLabel,
	MultiComboboxFormFieldRHF,
	NumberInput,
	NumberInputFormFieldRHF,
	Spinner,
	SwitchFormFieldRHF,
	TextareaFormFieldRHF,
	toast,
	Toggle,
} from '@focus-sash/ui';
import { zodResolver } from '@hookform/resolvers/zod';
import { Plus, Trash2 } from 'lucide-react';
import { Controller, FormProvider, useFieldArray, useForm, useWatch } from 'react-hook-form';
import { formatLabelOf, toFormatOptions } from '@/lib/formats';
import {
	ArchetypeFormSchema,
	type ArchetypeFormValues,
} from '@/lib/schemas/archetypes/archetypeForm.schema';
import { SpeciesMultiCombobox } from '../Notebook/SpeciesMultiCombobox';
import { PaletteColorField } from '../Palette/PaletteColorField';

/** What a new or edited archetype starts from: its own values, a suggestion's, or a blank one. */
const toValues = (archetype: Archetype | ArchetypeSuggestion | null): ArchetypeFormValues => ({
	name: archetype?.name ?? '',
	formatIds: archetype && 'formatIds' in archetype ? archetype.formatIds : [],
	description: archetype && 'description' in archetype ? archetype.description : '',
	color: archetype && 'color' in archetype ? archetype.color : null,
	tagThreshold: archetype?.tagThreshold ?? 3,
	preset: false,
	groups: archetype
		? archetype.groups.map(({ pokemon, weight, required }) => ({ pokemon, weight, required }))
		: [{ pokemon: [], weight: 2, required: false }],
});

/**
 * Adds or edits an archetype: rows of Pokémon that tell it apart, each row holding Pokémon doing the
 * same job and weighing how much it says (some rows required), and the total an opponent team has
 * to reach for the automatic tag. It applies to every regulation unless restricted to some.
 */
export const ArchetypeForm = ({
	archetype,
	suggested,
	canAddPreset,
	onDone,
}: {
	/** None for a new one. */
	archetype: Archetype | null;
	/** A new one started from a suggestion. */
	suggested?: ArchetypeSuggestion;
	/** Admins may add presets every user has. */
	canAddPreset: boolean;
	onDone: () => void;
}) => {
	const { data: formats = [] } = useFormats();
	const saveArchetype = useSaveArchetype();
	const form = useForm<ArchetypeFormValues>({
		resolver: zodResolver(ArchetypeFormSchema),
		defaultValues: toValues(suggested ?? archetype),
	});
	const rows = useFieldArray({ control: form.control, name: 'groups' });
	const [groups, threshold, formatIds] = useWatch({
		control: form.control,
		name: ['groups', 'tagThreshold', 'formatIds'],
	});
	// A regulation no longer played is offered only while the archetype is restricted to it.
	const formatOptions = [
		...toFormatOptions(formats),
		...(archetype?.formatIds ?? [])
			.filter((formatId) => formats.some(({ id, isActive }) => id === formatId && !isActive))
			.map((formatId) => ({ value: formatId, label: formatLabelOf(formats, formatId) })),
	];
	/** Matches tagged with it that the restriction leaves out: saving takes the tag off them. */
	const leftOut = (archetype?.matchesByFormat ?? []).filter(
		({ formatId }) => !appliesToFormat(formatIds, formatId)
	);
	const filled = groups.filter((row) => row.pokemon.length);
	const total = filled.reduce((sum, row) => sum + row.weight, 0);
	const picked = groups.reduce((sum, row) => sum + row.pokemon.length, 0);
	const requiredRows = filled.filter((row) => row.required).length;
	const groupsError = form.formState.errors.groups;

	const onSubmit = async ({ groups: list, tagThreshold, ...values }: ArchetypeFormValues) => {
		const chosen = list.flatMap(({ pokemon, weight, required }) =>
			pokemon.length ? [{ speciesIds: pokemon.map((mon) => mon.speciesId), weight, required }] : []
		);
		try {
			await saveArchetype.mutateAsync({
				archetypeId: archetype?.id,
				// Without Pokémon it is a tag given by hand only.
				archetype: {
					...values,
					groups: chosen,
					tagThreshold: chosen.length ? tagThreshold : null,
				},
			});
			toast.success(
				archetype ? 'Archetype saved; matches tagged again' : 'Archetype added; matches tagged'
			);
			onDone();
		} catch {
			// useSaveArchetype shows the error.
		}
	};

	return (
		<FormProvider {...form}>
			<form
				className='flex flex-col gap-5 rounded-xl border border-accent/40 bg-background/60 p-4'
				onSubmit={form.handleSubmit(onSubmit)}
				noValidate
			>
				<div className='grid gap-4 sm:grid-cols-2'>
					<InputFormFieldRHF<ArchetypeFormValues>
						name='name'
						label='Name'
						placeholder='e.g. Sun, Trick Room, Rain'
						maxLength={40}
						autocomplete={false}
					/>
					<MultiComboboxFormFieldRHF<ArchetypeFormValues>
						name='formatIds'
						label='Only in regulations'
						placeholder='Every regulation'
						searchable={false}
						options={formatOptions}
						description={
							leftOut.length
								? `Saving takes the tag off your matches in ${leftOut
										.map(
											({ formatId, matches }) => `${formatLabelOf(formats, formatId)} (${matches})`
										)
										.join(', ')}, tags given by hand too.`
								: 'Leave it empty for every regulation, new ones included.'
						}
					/>
				</div>
				<TextareaFormFieldRHF<ArchetypeFormValues>
					name='description'
					label='Description'
					placeholder='What the team does, what to watch for'
					rows={2}
				/>
				<PaletteColorField<ArchetypeFormValues> name='color' />
				<section className='flex flex-col gap-2'>
					<MonoLabel>Pokémon and weights</MonoLabel>
					<p className='text-xs text-muted'>
						Pokémon doing the same job share a row (e.g. the sun setters): a team with any of them
						scores the row&apos;s weight once. A required row has to be on the team. A core row
						weighs more than a common partner; forms count for their base species. A Mega form (e.g.
						Gengar-Mega) counts only when the team sheet holds its Mega Stone or it mega evolved in
						a game. Without Pokémon it is a tag you give matches by hand.
					</p>
					<ul className='flex flex-col gap-2'>
						{rows.fields.map((row, index) => (
							<li key={row.id} className='flex flex-wrap items-center gap-2 sm:flex-nowrap'>
								<span className='min-w-0 basis-full sm:flex-1 sm:basis-auto'>
									<Controller
										control={form.control}
										name={`groups.${index}.pokemon`}
										render={({ field }) => (
											<SpeciesMultiCombobox
												label={`Pokémon of row ${index + 1}`}
												placeholder='Pokémon doing one job'
												nameEach
												withMegas
												value={field.value}
												onChange={field.onChange}
												max={ARCHETYPE_MAX_SPECIES - picked + field.value.length}
												taken={groups.flatMap((other, at) =>
													at === index ? [] : other.pokemon.map((mon) => mon.speciesId)
												)}
											/>
										)}
									/>
								</span>
								<Controller
									control={form.control}
									name={`groups.${index}.weight`}
									render={({ field }) => (
										<NumberInput
											aria-label={`Weight of row ${index + 1}`}
											value={field.value}
											onChange={(weight) => field.onChange(weight ?? 1)}
											min={1}
											max={10}
											className='w-32'
										/>
									)}
								/>
								<Controller
									control={form.control}
									name={`groups.${index}.required`}
									render={({ field }) => (
										<Toggle
											variant='outline'
											aria-label={`Row ${index + 1} required`}
											pressed={field.value}
											onPressedChange={field.onChange}
										>
											required
										</Toggle>
									)}
								/>
								<Button
									type='button'
									size='sm'
									variant='ghost'
									className='w-8 px-0'
									aria-label={`Remove row ${index + 1}`}
									disabled={rows.fields.length === 1}
									onClick={() => rows.remove(index)}
								>
									<Trash2 aria-hidden />
								</Button>
							</li>
						))}
					</ul>
					{groupsError && <FieldError errors={[groupsError.root ?? groupsError]} />}
					{rows.fields.length < ARCHETYPE_MAX_GROUPS && (
						<Button
							type='button'
							size='sm'
							variant='secondary'
							className='self-start'
							onClick={() => rows.append({ pokemon: [], weight: 1, required: false })}
						>
							<Plus aria-hidden />
							Add a row
						</Button>
					)}
				</section>
				<div className='grid items-start gap-4 sm:grid-cols-2'>
					{total > 0 && (
						<NumberInputFormFieldRHF<ArchetypeFormValues>
							name='tagThreshold'
							label='Tag at'
							description={`An opponent team is tagged when its rows weigh ${threshold || '…'} or more together${requiredRows ? `, with a Pokémon of every required row` : ''}; the rows weigh ${total} in all.`}
							min={1}
							max={120}
						/>
					)}
					{canAddPreset && !archetype && (
						<SwitchFormFieldRHF<ArchetypeFormValues>
							name='preset'
							label='Preset for every user'
							description='Every user gets it; only admins can change it.'
						/>
					)}
				</div>
				<div className='flex justify-end gap-2'>
					<Button type='button' variant='ghost' onClick={onDone}>
						Cancel
					</Button>
					<Button type='submit' variant='primary' disabled={form.formState.isSubmitting}>
						{form.formState.isSubmitting && <Spinner className='text-white' />}
						{archetype ? 'Save archetype' : 'Add archetype'}
					</Button>
				</div>
			</form>
		</FormProvider>
	);
};
