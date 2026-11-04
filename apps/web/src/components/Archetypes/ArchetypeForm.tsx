'use client';

import type { Archetype } from '@focus-sash/contracts';
import { useFormats, useSaveArchetype } from '@focus-sash/hooks';
import {
	Button,
	FieldError,
	InputFormFieldRHF,
	MonoLabel,
	NumberInput,
	NumberInputFormFieldRHF,
	SelectFormFieldRHF,
	Spinner,
	SwitchFormFieldRHF,
	TextareaFormFieldRHF,
	toast,
} from '@focus-sash/ui';
import { zodResolver } from '@hookform/resolvers/zod';
import { Plus, Trash2 } from 'lucide-react';
import { useEffect } from 'react';
import { Controller, FormProvider, useFieldArray, useForm, useWatch } from 'react-hook-form';
import { pickDefaultFormatId, toFormatOptions } from '@/lib/formats';
import {
	ArchetypeFormSchema,
	type ArchetypeFormValues,
} from '@/lib/schemas/archetypes/archetypeForm.schema';
import { SpeciesCombobox } from '../Notebook/SpeciesCombobox';

const MAX_SPECIES = 12;

const toValues = (archetype: Archetype | null, formatId: string): ArchetypeFormValues => ({
	name: archetype?.name ?? '',
	formatId: archetype?.formatId ?? formatId,
	description: archetype?.description ?? '',
	tagThreshold: archetype?.tagThreshold ?? 3,
	preset: false,
	species: archetype
		? archetype.species.map(({ mon, weight }) => ({ mon, weight }))
		: [{ mon: null, weight: 2 }],
});

/**
 * Adds or edits an archetype: the Pokémon that tell it apart, each weighing how much it says, and
 * the total an opponent team has to reach for the automatic tag.
 */
export const ArchetypeForm = ({
	archetype,
	canAddPreset,
	onDone,
}: {
	/** None for a new one. */
	archetype: Archetype | null;
	/** Admins may add presets every user has. */
	canAddPreset: boolean;
	onDone: () => void;
}) => {
	const { data: formats = [] } = useFormats();
	const saveArchetype = useSaveArchetype();
	const form = useForm<ArchetypeFormValues>({
		resolver: zodResolver(ArchetypeFormSchema),
		defaultValues: toValues(archetype, pickDefaultFormatId(formats)),
	});
	// The formats may load after the form: a new archetype then takes the newest one.
	useEffect(() => {
		if (!form.getValues('formatId') && formats.length) {
			form.setValue('formatId', pickDefaultFormatId(formats));
		}
	}, [form, formats]);
	const rows = useFieldArray({ control: form.control, name: 'species' });
	const [species, threshold] = useWatch({
		control: form.control,
		name: ['species', 'tagThreshold'],
	});
	const total = species.reduce((sum, row) => sum + (row.mon ? row.weight : 0), 0);
	const speciesError = form.formState.errors.species;

	const onSubmit = async ({ species: list, tagThreshold, ...values }: ArchetypeFormValues) => {
		const chosen = list.flatMap((row) =>
			row.mon ? [{ speciesId: row.mon.speciesId, weight: row.weight }] : []
		);
		try {
			await saveArchetype.mutateAsync({
				archetypeId: archetype?.id,
				// Without Pokémon it is a tag given by hand only.
				archetype: {
					...values,
					species: chosen,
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
					<SelectFormFieldRHF<ArchetypeFormValues>
						name='formatId'
						label='Format'
						placeholder='Pick a format'
						options={toFormatOptions(formats)}
					/>
				</div>
				<TextareaFormFieldRHF<ArchetypeFormValues>
					name='description'
					label='Description'
					placeholder='What the team does, what to watch for'
					rows={2}
				/>
				<section className='flex flex-col gap-2'>
					<MonoLabel>Pokémon and weights</MonoLabel>
					<p className='text-xs text-muted'>
						A core Pokémon weighs more than a common partner. Forms count for their base species.
						Without Pokémon it is a tag you give matches by hand.
					</p>
					<ul className='flex flex-col gap-2'>
						{rows.fields.map((row, index) => (
							<li key={row.id} className='flex items-center gap-2'>
								<span className='min-w-0 flex-1'>
									<Controller
										control={form.control}
										name={`species.${index}.mon`}
										render={({ field }) => (
											<SpeciesCombobox
												label={`Pokémon ${index + 1}`}
												value={field.value}
												onChange={field.onChange}
												taken={species.flatMap((other, at) =>
													at !== index && other.mon ? [other.mon.speciesId] : []
												)}
											/>
										)}
									/>
								</span>
								<Controller
									control={form.control}
									name={`species.${index}.weight`}
									render={({ field }) => (
										<NumberInput
											aria-label={`Weight of Pokémon ${index + 1}`}
											value={field.value}
											onChange={(weight) => field.onChange(weight ?? 1)}
											min={1}
											max={10}
											className='w-32'
										/>
									)}
								/>
								<Button
									type='button'
									size='sm'
									variant='ghost'
									className='w-8 px-0'
									aria-label={`Remove Pokémon ${index + 1}`}
									disabled={rows.fields.length === 1}
									onClick={() => rows.remove(index)}
								>
									<Trash2 aria-hidden />
								</Button>
							</li>
						))}
					</ul>
					{speciesError && <FieldError errors={[speciesError.root ?? speciesError]} />}
					{rows.fields.length < MAX_SPECIES && (
						<Button
							type='button'
							size='sm'
							variant='secondary'
							className='self-start'
							onClick={() => rows.append({ mon: null, weight: 1 })}
						>
							<Plus aria-hidden />
							Add a Pokémon
						</Button>
					)}
				</section>
				<div className='grid items-start gap-4 sm:grid-cols-2'>
					{total > 0 && (
						<NumberInputFormFieldRHF<ArchetypeFormValues>
							name='tagThreshold'
							label='Tag at'
							description={`An opponent team is tagged when its Pokémon weigh ${threshold || '…'} or more together; these weigh ${total} in all.`}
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
