'use client';

import { deriveMatchResult, type MatchDetail } from '@focus-sash/contracts';
import { ApiRequestError, useCreateMatch, useTeam, useUpdateMatch } from '@focus-sash/hooks';
import {
	Button,
	DialogFooter,
	InputFormFieldRHF,
	MonoLabel,
	Spinner,
	TextareaFormFieldRHF,
	ToggleGroupFormFieldRHF,
	toast,
} from '@focus-sash/ui';
import { zodResolver } from '@hookform/resolvers/zod';
import { Plus } from 'lucide-react';
import { useState } from 'react';
import { FormProvider, useFieldArray, useForm, useWatch, type Path } from 'react-hook-form';
import { formatPlayedAt } from '@/lib/formatPlayedAt';
import { newNotebookGame } from '@/lib/newNotebookGame';
import { notebookDrafts } from '@/lib/notebookDrafts';
import {
	MatchNotebookFormSchema,
	NOT_FINISHED,
	type MatchNotebookFormValues,
} from '@/lib/schemas/matches/matchNotebookForm.schema';
import { toMatchNotes } from '@/lib/toMatchNotes';
import { toNotebookErrorPath } from '@/lib/toNotebookErrorPath';
import { toNotebookValues } from '@/lib/toNotebookValues';
import { GameFields } from './GameFields';
import type { INotebookMon } from './NotebookMon.interface';
import { OpponentSixFields } from './OpponentSixFields';
import { useNotebookDraft } from './useNotebookDraft';

const MAX_GAMES = 3;

/**
 * The match notebook: who, when, their six and each game with both sides' picks. A new match is
 * noted for `teamId`; an existing one is edited from the version it was loaded at.
 */
export const MatchNotebookForm = ({
	teamId,
	match,
	onSaved,
	onCancel,
}: {
	teamId: string;
	match: MatchDetail | null;
	onSaved: () => void;
	onCancel: () => void;
}) => {
	const draftKey = match ? `${match.id}@${match.version}` : `new:${teamId}`;
	// Read once: what was typed here before and not saved comes back.
	const [draft] = useState(() => notebookDrafts.read(draftKey));
	const [restored, setRestored] = useState(draft !== null);
	const form = useForm<MatchNotebookFormValues>({
		resolver: zodResolver(MatchNotebookFormSchema),
		defaultValues: draft?.values ?? toNotebookValues(match),
	});
	const { clear: clearDraft } = useNotebookDraft(draftKey, form);
	const games = useFieldArray({ control: form.control, name: 'games' });
	const bestOf = useWatch({ control: form.control, name: 'bestOf' });
	const results = useWatch({ control: form.control, name: 'games' }).map((game) =>
		game.result === NOT_FINISHED ? null : game.result
	);
	const opponentTeam = useWatch({ control: form.control, name: 'opponentTeam' });
	const { data: team } = useTeam(teamId);
	const createMatch = useCreateMatch();
	const updateMatch = useUpdateMatch();

	const teamMons: INotebookMon[] = (team?.members ?? []).map(({ species }) => ({
		speciesId: species.id,
		name: species.name,
		spriteId: species.spriteId,
	}));
	// An imported game may have picks from an older six of the team: they stay pickable.
	(match?.games ?? [])
		.flatMap((game) => game.picks)
		.forEach((pick) => {
			if (!teamMons.some((mon) => mon.speciesId === pick.speciesId)) {
				teamMons.push({ speciesId: pick.speciesId, name: pick.name, spriteId: pick.spriteId });
			}
		});
	const theirSix = opponentTeam.flatMap((slot) => (slot.mon ? [slot.mon] : []));
	const decided = deriveMatchResult(Number(bestOf), results) !== null;
	const canAddGame =
		bestOf === '3' &&
		games.fields.length < MAX_GAMES &&
		!decided &&
		results[results.length - 1] !== null;

	const onSubmit = async (values: MatchNotebookFormValues) => {
		const notes = toMatchNotes(values, match?.playedAt);
		try {
			if (match) {
				await updateMatch.mutateAsync({
					matchId: match.id,
					edit: { ...notes, version: match.version },
				});
			} else {
				await createMatch.mutateAsync({
					...notes,
					teamId,
					games: notes.games.map(({ id: _id, ...game }) => game),
				});
			}
			clearDraft();
			toast.success(match ? 'Match saved' : 'Match noted');
			onSaved();
		} catch (error) {
			// The hooks show the error; the fields it is about are marked too.
			if (error instanceof ApiRequestError) {
				error.details.forEach((detail) => {
					const path = toNotebookErrorPath(detail.field);
					if (path) {
						form.setError(path as Path<MatchNotebookFormValues>, { message: detail.message });
					}
				});
			}
		}
	};

	return (
		<FormProvider {...form}>
			<form className='flex flex-col gap-6' onSubmit={form.handleSubmit(onSubmit)} noValidate>
				{restored && draft && (
					<p
						role='status'
						className='flex flex-wrap items-center justify-between gap-3 rounded-lg border border-accent/40 bg-accent-muted px-4 py-3 text-sm'
					>
						{`Restored what you noted on ${formatPlayedAt(draft.savedAt)} without saving.`}
						<Button
							type='button'
							size='sm'
							variant='secondary'
							onClick={() => {
								clearDraft();
								form.reset(toNotebookValues(match));
								setRestored(false);
							}}
						>
							Discard it
						</Button>
					</p>
				)}
				<div className='grid gap-4 sm:grid-cols-2 lg:grid-cols-4'>
					<InputFormFieldRHF<MatchNotebookFormValues>
						name='opponentName'
						label='Opponent'
						placeholder='Name'
						maxLength={100}
						autocomplete={false}
					/>
					<InputFormFieldRHF<MatchNotebookFormValues>
						name='roundLabel'
						label='Round'
						placeholder='e.g. Swiss R3'
						autocomplete={false}
					/>
					<InputFormFieldRHF<MatchNotebookFormValues>
						name='playedAt'
						label='Played'
						type='datetime-local'
					/>
					<ToggleGroupFormFieldRHF<MatchNotebookFormValues>
						name='bestOf'
						label='Format'
						options={[
							// A Bo1 has one game: remove the others first.
							{ value: '1', label: 'Bo1', disabled: games.fields.length > 1 },
							{ value: '3', label: 'Bo3' },
						]}
					/>
				</div>

				<OpponentSixFields />

				<section className='flex flex-col gap-3'>
					<MonoLabel>Games</MonoLabel>
					{games.fields.map((game, index) => (
						<GameFields
							key={game.id}
							index={index}
							teamMons={teamMons}
							theirSix={theirSix}
							onRemove={
								index > 0 && index === games.fields.length - 1
									? () => games.remove(index)
									: undefined
							}
						/>
					))}
					{bestOf === '3' && games.fields.length < MAX_GAMES && (
						<Button
							type='button'
							size='sm'
							variant='secondary'
							className='self-start'
							disabled={!canAddGame}
							title={canAddGame ? undefined : 'Note the result of the last game first'}
							onClick={() => games.append(newNotebookGame())}
						>
							<Plus aria-hidden />
							{`Add game ${games.fields.length + 1}`}
						</Button>
					)}
				</section>

				<TextareaFormFieldRHF<MatchNotebookFormValues>
					name='notes'
					label='Match notes'
					placeholder='Their plan, what worked, what to change…'
					rows={3}
				/>

				<DialogFooter>
					<Button type='button' variant='ghost' onClick={onCancel}>
						Cancel
					</Button>
					<Button type='submit' variant='primary' disabled={form.formState.isSubmitting}>
						{form.formState.isSubmitting && <Spinner className='text-white' />}
						{match ? 'Save changes' : 'Save match'}
					</Button>
				</DialogFooter>
			</form>
		</FormProvider>
	);
};
