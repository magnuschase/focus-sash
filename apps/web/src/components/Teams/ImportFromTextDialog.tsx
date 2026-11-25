'use client';

import type { Team } from '@focus-sash/contracts';
import { useReplaceTeamPaste } from '@focus-sash/hooks';
import {
	Button,
	Dialog,
	DialogContent,
	DialogDescription,
	DialogFooter,
	DialogHeader,
	DialogTitle,
	DialogTrigger,
	Spinner,
	TextareaFormFieldRHF,
	toast,
} from '@focus-sash/ui';
import { zodResolver } from '@hookform/resolvers/zod';
import { useState, type ReactNode } from 'react';
import { FormProvider, useForm } from 'react-hook-form';
import {
	PasteTextFormSchema,
	type PasteTextFormValues,
} from '@/lib/schemas/teams/pasteTextForm.schema';

/**
 * The team's six as Showdown export text, opened by `children`, as Showdown's teambuilder imports
 * from text: change it or paste another team over it. The team keeps its name, format and matches.
 */
export const ImportFromTextDialog = ({ team, children }: { team: Team; children: ReactNode }) => {
	const [open, setOpen] = useState(false);
	const replacePaste = useReplaceTeamPaste();
	const form = useForm<PasteTextFormValues>({
		resolver: zodResolver(PasteTextFormSchema),
		// `values` keeps the text in sync after the team is refetched.
		values: { pasteText: team.pasteText ?? '' },
	});

	const onSubmit = async ({ pasteText }: PasteTextFormValues) => {
		try {
			await replacePaste.mutateAsync({ teamId: team.id, paste: { pasteText } });
			toast.success(`${team.name} updated`);
			setOpen(false);
		} catch {
			// useReplaceTeamPaste shows the error.
		}
	};

	return (
		<Dialog
			open={open}
			onOpenChange={(next) => {
				setOpen(next);
				if (!next) {
					form.reset();
				}
			}}
		>
			<DialogTrigger asChild>{children}</DialogTrigger>
			<DialogContent className='sm:max-w-xl'>
				<DialogHeader>
					<DialogTitle>import from text</DialogTitle>
					<DialogDescription>
						The team in Showdown&apos;s export format: change it here or paste another team over it.
						It keeps its name, format and matches.
						{team.pasteUrl &&
							' Its pokepaste link stays until you upload the new sets or save another link.'}
					</DialogDescription>
				</DialogHeader>
				<FormProvider {...form}>
					<form className='flex flex-col gap-5' onSubmit={form.handleSubmit(onSubmit)} noValidate>
						<TextareaFormFieldRHF<PasteTextFormValues>
							name='pasteText'
							label='Showdown export'
							placeholder={'Incineroar @ Sitrus Berry\nAbility: Intimidate\n- Fake Out'}
							rows={16}
						/>
						<DialogFooter>
							<Button
								type='submit'
								variant='primary'
								disabled={replacePaste.isPending || !form.formState.isDirty}
							>
								{replacePaste.isPending && <Spinner className='text-white' />}
								Save
							</Button>
						</DialogFooter>
					</form>
				</FormProvider>
			</DialogContent>
		</Dialog>
	);
};
