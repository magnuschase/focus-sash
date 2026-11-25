'use client';

import type { TeamMember } from '@focus-sash/contracts';
import { useUpdateTeamMember } from '@focus-sash/hooks';
import {
	Button,
	Dialog,
	DialogContent,
	DialogDescription,
	DialogFooter,
	DialogHeader,
	DialogTitle,
	DialogTrigger,
	FormFieldWrapperRHF,
	Spinner,
	toast,
} from '@focus-sash/ui';
import { zodResolver } from '@hookform/resolvers/zod';
import { Pencil } from 'lucide-react';
import { useState } from 'react';
import { useController, useForm } from 'react-hook-form';
import {
	MemberSetFormSchema,
	type MemberSetFormValues,
} from '@/lib/schemas/teams/memberSetForm.schema';
import { NatureCombobox } from '../Notebook/NatureCombobox';
import { StatPointsInputs } from '../Notebook/StatPointsInputs';

const toFormValues = ({ nature, evs }: TeamMember): MemberSetFormValues => ({
	nature: nature ?? '',
	evs: {
		hp: evs?.hp ?? 0,
		atk: evs?.atk ?? 0,
		def: evs?.def ?? 0,
		spa: evs?.spa ?? 0,
		spd: evs?.spd ?? 0,
		spe: evs?.spe ?? 0,
	},
});

/** Changes the stat alignment and Stat Points of one Pokémon of a team. */
export const MemberSetDialog = ({ teamId, member }: { teamId: string; member: TeamMember }) => {
	const [open, setOpen] = useState(false);
	const updateMember = useUpdateTeamMember();
	const name = member.nickname ?? member.species.name;
	const form = useForm<MemberSetFormValues>({
		resolver: zodResolver(MemberSetFormSchema),
		// `values` keeps the form in sync after the team is refetched.
		values: toFormValues(member),
	});
	const nature = useController({ control: form.control, name: 'nature' });
	const evs = useController({ control: form.control, name: 'evs' });

	const onSubmit = async (values: MemberSetFormValues) => {
		try {
			await updateMember.mutateAsync({
				teamId,
				slot: member.slot,
				patch: { nature: values.nature || null, evs: values.evs },
			});
			toast.success(`${name} updated`);
			setOpen(false);
		} catch {
			// useUpdateTeamMember shows the error.
		}
	};

	return (
		<Dialog
			open={open}
			onOpenChange={(next) => {
				setOpen(next);
				if (!next) {
					form.reset(toFormValues(member));
				}
			}}
		>
			<DialogTrigger asChild>
				<Button size='icon' variant='ghost' aria-label={`Edit the set of ${name}`}>
					<Pencil />
				</Button>
			</DialogTrigger>
			<DialogContent className='sm:max-w-lg'>
				<DialogHeader>
					<DialogTitle>{name}</DialogTitle>
					<DialogDescription>
						Change its stat alignment and Stat Points. The team&apos;s paste changes with them, so
						the calc and exports use the new set.
					</DialogDescription>
				</DialogHeader>
				<form className='flex flex-col gap-5' onSubmit={form.handleSubmit(onSubmit)} noValidate>
					<FormFieldWrapperRHF<MemberSetFormValues>
						name='nature'
						label='Nature'
						fieldState={nature.fieldState}
					>
						<NatureCombobox
							label={`Nature of ${name}`}
							value={nature.field.value}
							onChange={nature.field.onChange}
						/>
					</FormFieldWrapperRHF>
					<FormFieldWrapperRHF<MemberSetFormValues>
						name='evs'
						label='Stat Points'
						fieldState={evs.fieldState}
					>
						<StatPointsInputs
							value={evs.field.value}
							onChange={evs.field.onChange}
							name={name}
							wide
						/>
					</FormFieldWrapperRHF>
					<DialogFooter>
						<Button
							type='submit'
							variant='primary'
							disabled={updateMember.isPending || !form.formState.isDirty}
						>
							{updateMember.isPending && <Spinner className='text-white' />}
							Save
						</Button>
					</DialogFooter>
				</form>
			</DialogContent>
		</Dialog>
	);
};
