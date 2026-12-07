'use client';

import { Button, InputFormFieldRHF, Spinner, ToggleGroupFormFieldRHF, toast } from '@focus-sash/ui';
import { zodResolver } from '@hookform/resolvers/zod';
import { Download } from 'lucide-react';
import { useEffect } from 'react';
import { FormProvider, useForm } from 'react-hook-form';
import type { CalcMember } from '@/lib/calc/CalcMember.type';
import { saveFile } from '@/lib/saveFile';
import {
	TEAM_LIST_FIELD_MAX_LENGTH,
	TeamListFormSchema,
	TeamListPlayerSchema,
	type TeamListFormValues,
} from '@/lib/schemas/teamList/teamListForm.schema';
import { AGE_DIVISION } from '@/lib/teamList/AgeDivision.enum';
import { createTeamListPdf } from '@/lib/teamList/createTeamListPdf';
import { teamListPlayerStorage } from '@/lib/teamList/teamListPlayerStorage';
import { TEAM_LIST_PAGES } from '@/lib/teamList/TeamListPages.enum';
import { toTeamListPokemon } from '@/lib/teamList/toTeamListPokemon';

const EMPTY: TeamListFormValues = {
	playerName: '',
	trainerName: '',
	battleTeam: '',
	switchName: '',
	playerId: '',
	birthDate: '',
	supportId: '',
	division: AGE_DIVISION.Masters,
	pages: TEAM_LIST_PAGES.Both,
};

const DIVISION_OPTIONS = [
	{ value: AGE_DIVISION.Juniors, label: 'Juniors' },
	{ value: AGE_DIVISION.Seniors, label: 'Seniors' },
	{ value: AGE_DIVISION.Masters, label: 'Masters' },
];

const PAGE_OPTIONS = [
	{ value: TEAM_LIST_PAGES.Both, label: 'Both' },
	{ value: TEAM_LIST_PAGES.Staff, label: 'Staff' },
	{ value: TEAM_LIST_PAGES.Opponents, label: 'Opponents' },
];

/** The player's details, remembered for the next sheet, and the download of the filled-in form. */
export const TeamSheetForm = ({ members }: { members: CalcMember[] }) => {
	const form = useForm<TeamListFormValues>({
		resolver: zodResolver(TeamListFormSchema),
		defaultValues: EMPTY,
	});
	const { isSubmitting } = form.formState;

	// The browser's storage is not there while the page renders on the server.
	useEffect(() => {
		const player = teamListPlayerStorage.read();
		if (player) {
			form.reset({ ...EMPTY, ...player });
		}
	}, [form]);

	const onSubmit = async (values: TeamListFormValues) => {
		teamListPlayerStorage.write(TeamListPlayerSchema.parse(values));
		try {
			const { file, unwritten } = await createTeamListPdf(values, members.map(toTeamListPokemon));
			saveFile(`team-sheet-${values.pages}.pdf`, file);
			if (unwritten.length) {
				toast.warning(
					`Write these in by hand, the sheet's font has no such letters: ${unwritten.join(', ')}`
				);
			}
		} catch {
			toast.error('The team sheet could not be made. Check your connection and try again.');
		}
	};

	return (
		<FormProvider {...form}>
			<form className='flex flex-col gap-5' onSubmit={form.handleSubmit(onSubmit)} noValidate>
				<div className='grid gap-5 sm:grid-cols-2'>
					<InputFormFieldRHF<TeamListFormValues>
						name='playerName'
						label='Player name'
						maxLength={TEAM_LIST_FIELD_MAX_LENGTH}
					/>
					<InputFormFieldRHF<TeamListFormValues>
						name='trainerName'
						label='Trainer name in game'
						maxLength={TEAM_LIST_FIELD_MAX_LENGTH}
					/>
					<InputFormFieldRHF<TeamListFormValues>
						name='battleTeam'
						label='Battle team number / name'
						maxLength={TEAM_LIST_FIELD_MAX_LENGTH}
						autocomplete={false}
					/>
					<InputFormFieldRHF<TeamListFormValues>
						name='switchName'
						label='Switch profile name'
						maxLength={TEAM_LIST_FIELD_MAX_LENGTH}
					/>
					<InputFormFieldRHF<TeamListFormValues>
						name='playerId'
						label='Player ID'
						description='Staff page only.'
						autocomplete={false}
					/>
					<InputFormFieldRHF<TeamListFormValues>
						name='birthDate'
						label='Date of birth'
						type='date'
						description='Staff page only, printed as month / day / year.'
					/>
					<InputFormFieldRHF<TeamListFormValues>
						name='supportId'
						label='Support ID'
						description='Staff page only.'
						maxLength={TEAM_LIST_FIELD_MAX_LENGTH}
						autocomplete={false}
					/>
					<ToggleGroupFormFieldRHF<TeamListFormValues>
						name='division'
						label='Age division'
						options={DIVISION_OPTIONS}
					/>
				</div>
				<ToggleGroupFormFieldRHF<TeamListFormValues>
					name='pages'
					label='Pages'
					options={PAGE_OPTIONS}
					description='Staff get every stat; opponents see the sets without them.'
				/>
				<Button
					type='submit'
					variant='primary'
					className='self-start'
					disabled={isSubmitting || members.length === 0}
				>
					{isSubmitting ? <Spinner className='text-white' /> : <Download aria-hidden />}
					Download PDF
				</Button>
			</form>
		</FormProvider>
	);
};
