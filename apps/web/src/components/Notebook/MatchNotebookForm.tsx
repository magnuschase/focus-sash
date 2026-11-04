'use client';

import type { MatchDetail, ParsedPaste } from '@focus-sash/contracts';
import {
	ApiRequestError,
	useCreateMatch,
	useSetMatchTags,
	useTeam,
	useUpdateMatch,
} from '@focus-sash/hooks';
import {
	Button,
	FormFieldWrapper,
	InputFormFieldRHF,
	MonoLabel,
	Spinner,
	TextareaFormFieldRHF,
	ToggleGroupFormFieldRHF,
	toast,
} from '@focus-sash/ui';
import { zodResolver } from '@hookform/resolvers/zod';
import Link from 'next/link';
import { useState } from 'react';
import { FormProvider, useForm, useWatch, type Path } from 'react-hook-form';
import { formatPlayedAt } from '@/lib/formatPlayedAt';
import { notebookDrafts } from '@/lib/notebookDrafts';
import {
	MatchNotebookFormSchema,
	type MatchNotebookFormValues,
} from '@/lib/schemas/matches/matchNotebookForm.schema';
import { toMatchNotes } from '@/lib/toMatchNotes';
import { toNotebookErrorPath } from '@/lib/toNotebookErrorPath';
import { toNotebookValues } from '@/lib/toNotebookValues';
import { GameRow } from './GameRow';
import { MatchTagsField, NewMatchTagsField } from './MatchTagsField';
import type { INotebookMon } from './NotebookMon.interface';
import { OpponentTeamGrid } from './OpponentTeamGrid';
import { PasteImportButton } from './PasteImportButton';
import { useMegaStones } from './useMegaStones';
import { useNotebookDraft } from './useNotebookDraft';

const MOVES = 4;

const banner =
	'flex flex-wrap items-center justify-between gap-3 rounded-lg border border-accent/40 bg-accent-muted px-4 py-3 text-sm';

/**
 * The match notebook: a title and the opponent, their six with each set, then every game with
 * what both sides brought and who mega evolved, and the notes. A new match is noted for `teamId`;
 * an existing one is edited from the version it was loaded at.
 */
export const MatchNotebookForm = ({
	teamId,
	match,
	onSaved,
}: {
	teamId: string;
	match: MatchDetail | null;
	onSaved: () => void;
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
	const [bestOf, opponentTeam, games] = useWatch({
		control: form.control,
		name: ['bestOf', 'opponentTeam', 'games'],
	});
	const { data: team } = useTeam(teamId);
	const holdsMegaStone = useMegaStones();
	const createMatch = useCreateMatch();
	const updateMatch = useUpdateMatch();
	const setTags = useSetMatchTags();
	/** The tags of a new note, given once it is saved. */
	const [newTags, setNewTags] = useState<{ archetypeIds: string[]; names: string[] }>({
		archetypeIds: [],
		names: [],
	});

	const teamSix: INotebookMon[] = (team?.members ?? []).map(({ species }) => ({
		speciesId: species.id,
		name: species.name,
		spriteId: species.spriteId,
	}));
	// An imported game may have picks from an older six of the team: they stay pickable.
	(match?.games ?? [])
		.flatMap((game) => game.picks)
		.forEach((pick) => {
			if (!teamSix.some((mon) => mon.speciesId === pick.speciesId)) {
				teamSix.push({ speciesId: pick.speciesId, name: pick.name, spriteId: pick.spriteId });
			}
		});
	const theirSix = opponentTeam.flatMap((slot) => (slot.mon ? [slot.mon] : []));
	const canMegaEvolve = {
		self: (mon: INotebookMon) =>
			holdsMegaStone(
				mon.name,
				team?.members.find((member) => member.species.id === mon.speciesId)?.item
			),
		opponent: (mon: INotebookMon) =>
			holdsMegaStone(
				mon.name,
				opponentTeam.find((slot) => slot.mon?.speciesId === mon.speciesId)?.item
			),
	};
	const laterGamesNoted = games
		.slice(1)
		.some((game) => game.result || game.notes.trim() || game.self.slots.some(Boolean));

	const fillFromPaste = ({ members }: ParsedPaste) => {
		form.setValue(
			'opponentTeam',
			opponentTeam.map((slot, index) => {
				const member = members[index];
				return member
					? {
							mon: {
								speciesId: member.species.id,
								name: member.species.name,
								spriteId: member.species.spriteId,
							},
							item: member.item ?? '',
							ability: member.ability ?? '',
							nature: member.nature ?? '',
							moves: Array.from({ length: MOVES }, (_, move) => member.moves[move] ?? ''),
						}
					: { mon: null, item: '', ability: '', nature: '', moves: ['', '', '', ''] };
			}),
			{ shouldDirty: true }
		);
		toast.success(`Filled the opponent team from the paste (${members.length} Pokémon)`);
	};

	const onSubmit = async (values: MatchNotebookFormValues) => {
		const notes = toMatchNotes(values);
		try {
			if (match) {
				await updateMatch.mutateAsync({
					matchId: match.id,
					edit: { ...notes, version: match.version },
				});
			} else {
				const created = await createMatch.mutateAsync({
					...notes,
					teamId,
					games: notes.games.map(({ id: _id, ...game }) => game),
				});
				// Its automatic tags stay, with the ones picked or typed in.
				if (newTags.archetypeIds.length || newTags.names.length) {
					await setTags.mutateAsync({
						matchId: created.id,
						archetypeIds: [
							...new Set([...created.tags.map((tag) => tag.archetypeId), ...newTags.archetypeIds]),
						],
						names: newTags.names,
					});
				}
			}
			clearDraft();
			toast.success(match ? 'Match saved' : 'Note added');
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
			<form className='flex flex-col gap-8' onSubmit={form.handleSubmit(onSubmit)} noValidate>
				{restored && draft && (
					<p role='status' className={banner}>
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

				<div className='grid items-end gap-4 md:grid-cols-[minmax(0,2fr)_minmax(0,2fr)_auto_auto]'>
					<InputFormFieldRHF<MatchNotebookFormValues>
						name='title'
						label='Title'
						placeholder='Round, tournament or any label, e.g. Worlds Day 1 R3'
						maxLength={100}
						autocomplete={false}
					/>
					<InputFormFieldRHF<MatchNotebookFormValues>
						name='opponentName'
						label='Opponent'
						placeholder='Name'
						maxLength={100}
						autocomplete={false}
					/>
					<ToggleGroupFormFieldRHF<MatchNotebookFormValues>
						name='bestOf'
						label='Format'
						options={[
							// A Bo1 has one game: empty games 2 and 3 first.
							{ value: '1', label: 'Bo1', disabled: laterGamesNoted },
							{ value: '3', label: 'Bo3' },
						]}
					/>
					{/* In a field of its own, so it lines up with the inputs beside it. */}
					<FormFieldWrapper name='opponentPaste' label='Team sheet' error={null}>
						<PasteImportButton id='opponentPaste' onImport={fillFromPaste} />
					</FormFieldWrapper>
				</div>

				{match ? (
					<MatchTagsField match={match} />
				) : (
					<NewMatchTagsField formatId={team?.formatId} value={newTags} onChange={setNewTags} />
				)}

				<section className='flex flex-col gap-3'>
					<MonoLabel>Opponent Team</MonoLabel>
					{match?.opponentSheetFromReplay && (
						<p role='status' className='text-sm text-muted'>
							Their sets come from the open team sheet in the replay; saving keeps them.
						</p>
					)}
					<OpponentTeamGrid />
				</section>

				<section className='flex flex-col gap-6'>
					{(bestOf === '1' ? [0] : [0, 1, 2]).map((index) => (
						<GameRow
							key={index}
							index={index}
							teamSix={teamSix}
							theirSix={theirSix}
							canMegaEvolve={canMegaEvolve}
						/>
					))}
				</section>

				<TextareaFormFieldRHF<MatchNotebookFormValues>
					name='notes'
					label='Overall match notes'
					placeholder='Their plan, what worked, what to change…'
					rows={5}
				/>

				<div className='flex flex-wrap justify-end gap-2'>
					<Button asChild variant='ghost'>
						<Link href={`/teams/${teamId}/matches`}>Cancel</Link>
					</Button>
					<Button type='submit' variant='primary' disabled={form.formState.isSubmitting}>
						{form.formState.isSubmitting && <Spinner className='text-white' />}
						{match ? 'Save changes' : 'Save note'}
					</Button>
				</div>
			</form>
		</FormProvider>
	);
};
