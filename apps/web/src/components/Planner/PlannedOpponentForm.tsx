'use client';

import type { ParsedPaste, PlannedOpponent } from '@focus-sash/contracts';
import {
	ApiRequestError,
	useCreatePlannedOpponent,
	useTeam,
	useUpdatePlannedOpponent,
} from '@focus-sash/hooks';
import {
	Button,
	FormFieldWrapper,
	InputFormFieldRHF,
	MonoLabel,
	Spinner,
	TextareaFormFieldRHF,
	toast,
} from '@focus-sash/ui';
import { zodResolver } from '@hookform/resolvers/zod';
import { ExternalLink, Plus } from 'lucide-react';
import Link from 'next/link';
import { FormProvider, useFieldArray, useForm, useWatch, type Path } from 'react-hook-form';
import { appendNoteLine } from '@/lib/appendNoteLine';
import { toCalcMember } from '@/lib/calc/toCalcMember';
import { opponentTeamFromPaste } from '@/lib/opponentTeamFromPaste';
import {
	MAX_PLANS,
	PlannedOpponentFormSchema,
	type PlannedOpponentFormValues,
} from '@/lib/schemas/planner/plannedOpponentForm.schema';
import { toPlannerErrorPath } from '@/lib/toPlannerErrorPath';
import { toSavePlannedOpponent } from '@/lib/toSavePlannedOpponent';
import { CalcDialog } from '../Calc/CalcDialog';
import { PaletteColorField } from '../Palette/PaletteColorField';
import { CopyTeamButton } from '../Notebook/CopyTeamButton';
import type { INotebookMon } from '../Notebook/NotebookMon.interface';
import { OpponentTeamGrid } from '../Notebook/OpponentTeamGrid';
import { PasteImportButton } from '../Notebook/PasteImportButton';
import { PlanFields } from './PlanFields';
import { PlannedArchetypesField } from './PlannedArchetypesField';

const EMPTY_PLAN = { slots: ['', '', '', ''], notes: '', links: [] };

/**
 * The planner form for an opposing team: its name, its six with each set, the plans against it
 * (two leads and up to two in the back from the team) and notes. A new team is added to `teamId`'s
 * planner; an existing one is edited from the version it was loaded at.
 */
export const PlannedOpponentForm = ({
	teamId,
	planned,
	defaultValues,
	sourceMatchId,
	limitlessTournamentId,
	pokedataTournamentId,
	backTo,
	onSaved,
}: {
	teamId: string;
	planned: PlannedOpponent | null;
	defaultValues: PlannedOpponentFormValues;
	/** The match a new team's six was taken from. */
	sourceMatchId?: string;
	/** The Limitless tournament a new team's six was taken from. */
	limitlessTournamentId?: string;
	/** The Pokedata tournament a new team's six was taken from. */
	pokedataTournamentId?: string;
	backTo: string;
	onSaved: () => void;
}) => {
	const form = useForm<PlannedOpponentFormValues>({
		resolver: zodResolver(PlannedOpponentFormSchema),
		defaultValues,
	});
	const plans = useFieldArray({ control: form.control, name: 'plans' });
	const pasteUrl = useWatch({ control: form.control, name: 'pasteUrl' });
	const { data: team } = useTeam(teamId);
	const createPlanned = useCreatePlannedOpponent();
	const updatePlanned = useUpdatePlannedOpponent();
	const teamSix: INotebookMon[] = (team?.members ?? []).map(({ species }) => ({
		speciesId: species.id,
		name: species.name,
		spriteId: species.spriteId,
	}));

	const fillFromPaste = (paste: ParsedPaste, link: string | null) => {
		form.setValue('opponentTeam', opponentTeamFromPaste(paste), { shouldDirty: true });
		form.setValue('pasteUrl', link, { shouldDirty: true });
		toast.success(`Filled the opponent team from the paste (${paste.members.length} Pokémon)`);
	};

	const onSubmit = async (values: PlannedOpponentFormValues) => {
		const input = toSavePlannedOpponent(values);
		try {
			if (planned) {
				await updatePlanned.mutateAsync({
					plannedOpponentId: planned.id,
					edit: { ...input, version: planned.version },
				});
			} else {
				await createPlanned.mutateAsync({
					...input,
					teamId,
					sourceMatchId,
					limitlessTournamentId,
					pokedataTournamentId,
				});
			}
			toast.success(planned ? 'Opponent team saved' : 'Opponent team added to the planner');
			onSaved();
		} catch (error) {
			// The hooks show the error; the fields it is about are marked too.
			if (error instanceof ApiRequestError) {
				error.details.forEach((detail) => {
					const path = toPlannerErrorPath(detail.field);
					if (path) {
						form.setError(path as Path<PlannedOpponentFormValues>, { message: detail.message });
					}
				});
			}
		}
	};

	return (
		<FormProvider {...form}>
			<form className='flex flex-col gap-8' onSubmit={form.handleSubmit(onSubmit)} noValidate>
				<div className='grid items-end gap-4 md:grid-cols-[minmax(0,1fr)_auto]'>
					<InputFormFieldRHF<PlannedOpponentFormValues>
						name='name'
						label='Name'
						placeholder="The player or the archetype, e.g. Wolfe's Sun"
						maxLength={60}
						autocomplete={false}
					/>
					{/* In a field of its own, so it lines up with the input beside it. */}
					<FormFieldWrapper name='opponentPaste' label='Team sheet' error={null}>
						<PasteImportButton id='opponentPaste' onImport={fillFromPaste} />
					</FormFieldWrapper>
				</div>
				{pasteUrl && (
					<p className='-mt-5 flex flex-wrap items-center gap-2 text-xs text-muted'>
						Imported from
						<a
							href={pasteUrl}
							target='_blank'
							rel='noreferrer'
							className='inline-flex items-center gap-1 text-link hover:underline'
						>
							{pasteUrl.replace(/^https?:\/\//, '')}
							<ExternalLink aria-hidden className='size-3' />
						</a>
						<Button
							type='button'
							size='sm'
							variant='ghost'
							onClick={() => form.setValue('pasteUrl', null, { shouldDirty: true })}
						>
							Forget the link
						</Button>
					</p>
				)}
				<PaletteColorField<PlannedOpponentFormValues> name='color' />
				{planned && <PlannedArchetypesField planned={planned} formatId={team?.formatId} />}

				<section className='flex flex-col gap-3'>
					<div className='flex flex-wrap items-center justify-between gap-3'>
						<MonoLabel>Opponent Team</MonoLabel>
						<span className='flex items-center gap-2'>
							<CopyTeamButton getTeam={() => form.getValues('opponentTeam')} />
							<CalcDialog
								teamId={teamId}
								buttonLabel='Damage calc against this team'
								title='calc against this team'
								description='Your team against the six above. Results you add go to the notes below; save the form to keep them.'
								saveLabel='Add to team notes'
								getStart={() => ({
									opponentMembers: form
										.getValues('opponentTeam')
										.flatMap((slot) =>
											slot.mon ? [toCalcMember({ ...slot, mon: slot.mon })] : []
										),
									firstRight: 0,
								})}
								onSaveResult={(summary) => {
									form.setValue('notes', appendNoteLine(form.getValues('notes'), summary), {
										shouldDirty: true,
									});
									toast.success('Added to the notes on this team');
								}}
							/>
						</span>
					</div>
					<OpponentTeamGrid />
				</section>

				<section id='plans' className='flex scroll-mt-24 flex-col gap-3'>
					<div className='flex flex-wrap items-center justify-between gap-3'>
						<span className='flex flex-col gap-1'>
							<MonoLabel>Plans</MonoLabel>
							<span className='text-sm text-muted'>
								Which two of your team lead and which two stay in the back, and how the game should
								go. One for each way they may play.
							</span>
						</span>
						<Button
							type='button'
							variant='outline'
							disabled={plans.fields.length >= MAX_PLANS}
							onClick={() => plans.append(EMPTY_PLAN)}
						>
							<Plus aria-hidden />
							Add a plan
						</Button>
					</div>
					{plans.fields.map((plan, index) => (
						<PlanFields
							key={plan.id}
							index={index}
							teamSix={teamSix}
							onRemove={() => plans.remove(index)}
						/>
					))}
					{!plans.fields.length && (
						<p className='rounded-xl border border-dashed border-border px-4 py-6 text-center text-sm text-muted'>
							No plans yet: add one for each way you expect them to play.
						</p>
					)}
				</section>

				<TextareaFormFieldRHF<PlannedOpponentFormValues>
					name='notes'
					label='Notes on this team'
					placeholder='Their usual leads, speed tiers, items to watch out for…'
					rows={5}
				/>

				<div className='flex flex-wrap justify-end gap-2'>
					<Button asChild variant='ghost'>
						<Link href={backTo}>Cancel</Link>
					</Button>
					<Button type='submit' variant='primary' disabled={form.formState.isSubmitting}>
						{form.formState.isSubmitting && <Spinner className='text-white' />}
						{planned ? 'Save changes' : 'Add to the planner'}
					</Button>
				</div>
			</form>
		</FormProvider>
	);
};
