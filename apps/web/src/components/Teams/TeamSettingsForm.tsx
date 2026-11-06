'use client';

import type { Team } from '@focus-sash/contracts';
import { useFormats, useUpdateTeam } from '@focus-sash/hooks';
import { Button, InputFormFieldRHF, SelectFormFieldRHF, Spinner, toast } from '@focus-sash/ui';
import { zodResolver } from '@hookform/resolvers/zod';
import { FormProvider, useForm } from 'react-hook-form';
import { toFormatOptions } from '@/lib/formats';
import {
	TeamSettingsSchema,
	type TeamSettingsValues,
} from '@/lib/schemas/teams/teamSettings.schema';

export const TeamSettingsForm = ({ team }: { team: Team }) => {
	const { data: formats = [] } = useFormats();
	const updateTeam = useUpdateTeam();
	const form = useForm<TeamSettingsValues>({
		resolver: zodResolver(TeamSettingsSchema),
		// `values` keeps the form in sync after the team is refetched.
		values: { name: team.name, formatId: team.formatId },
	});

	const onSubmit = async (patch: TeamSettingsValues) => {
		try {
			await updateTeam.mutateAsync({ teamId: team.id, patch });
			toast.success('Team updated');
		} catch {
			// The mutation's hook shows the error.
		}
	};

	return (
		<FormProvider {...form}>
			<form
				className='grid gap-5 sm:grid-cols-[1fr_1fr_auto] sm:items-end'
				onSubmit={form.handleSubmit(onSubmit)}
				noValidate
			>
				<InputFormFieldRHF<TeamSettingsValues> name='name' label='Name' maxLength={60} />
				<SelectFormFieldRHF<TeamSettingsValues>
					name='formatId'
					label='Format'
					options={toFormatOptions(formats)}
				/>
				<Button type='submit' disabled={updateTeam.isPending || !form.formState.isDirty}>
					{updateTeam.isPending && <Spinner />}
					Save
				</Button>
			</form>
		</FormProvider>
	);
};
