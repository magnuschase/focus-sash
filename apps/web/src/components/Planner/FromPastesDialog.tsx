'use client';

import type { PlannedOpponentsImport } from '@focus-sash/contracts';
import { useImportPlannedOpponents } from '@focus-sash/hooks';
import { findPokepasteLinks } from '@focus-sash/integrations';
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
import { ClipboardList } from 'lucide-react';
import { useState } from 'react';
import { FormProvider, useForm, useWatch } from 'react-hook-form';
import {
	PasteImportFormSchema,
	type PasteImportFormValues,
} from '@/lib/schemas/planner/pasteImportForm.schema';
import { PaletteColorField } from '../Palette/PaletteColorField';

const DEFAULT_VALUES: PasteImportFormValues = { links: '', color: null };

const teamCount = (count: number) => `${count} ${count === 1 ? 'team' : 'teams'}`;

/**
 * Adds many opposing teams to the planner at once from their pokepast.es links, pasted one per
 * line or anywhere in a text (e.g. a column of a tournament's team list). The links it left out
 * are listed with why.
 */
export const FromPastesDialog = ({ teamId }: { teamId: string }) => {
	const [open, setOpen] = useState(false);
	const [skipped, setSkipped] = useState<PlannedOpponentsImport['skipped']>([]);
	const importPastes = useImportPlannedOpponents();
	const form = useForm<PasteImportFormValues>({
		resolver: zodResolver(PasteImportFormSchema),
		defaultValues: DEFAULT_VALUES,
	});
	const found = findPokepasteLinks(useWatch({ control: form.control, name: 'links' })).length;

	const onSubmit = async ({ links, color }: PasteImportFormValues) => {
		setSkipped([]);
		try {
			const result = await importPastes.mutateAsync({
				teamId,
				pasteUrls: findPokepasteLinks(links),
				color,
			});
			if (result.added.length) {
				toast.success(`Added ${teamCount(result.added.length)} to the planner`);
			}
			form.reset({ links: '', color });
			if (result.skipped.length) {
				setSkipped(result.skipped);
			} else {
				setOpen(false);
			}
		} catch {
			// useImportPlannedOpponents shows the error.
		}
	};

	return (
		<Dialog
			open={open}
			onOpenChange={(next) => {
				setOpen(next);
				if (!next) {
					setSkipped([]);
					form.reset(DEFAULT_VALUES);
				}
			}}
		>
			<DialogTrigger asChild>
				<Button variant='outline'>
					<ClipboardList aria-hidden />
					From pokepastes
				</Button>
			</DialogTrigger>
			<DialogContent className='sm:max-w-xl'>
				<DialogHeader>
					<DialogTitle>Add teams from pokepastes</DialogTitle>
					<DialogDescription>
						Each pokepast.es link becomes an opponent team in the planner, named by the paste&apos;s
						title or author and with its notes. Add your plans against each afterwards.
					</DialogDescription>
				</DialogHeader>
				<FormProvider {...form}>
					<form className='flex flex-col gap-5' onSubmit={form.handleSubmit(onSubmit)} noValidate>
						<TextareaFormFieldRHF<PasteImportFormValues>
							name='links'
							label='pokepast.es links'
							placeholder={'https://pokepast.es/…\nhttps://pokepast.es/…'}
							description={
								found
									? `${found} found. Pastes already in the planner are left out.`
									: 'One per line, or anywhere in pasted text, e.g. a column of a team list.'
							}
							rows={8}
						/>
						<PaletteColorField<PasteImportFormValues> name='color' label='Colour of every team' />

						{skipped.length > 0 && (
							<div className='flex flex-col gap-1.5'>
								<span className='text-sm text-muted'>Left out:</span>
								<ul className='flex max-h-48 flex-col gap-1 overflow-y-auto'>
									{skipped.map(({ pasteUrl, reason }) => (
										<li
											key={pasteUrl}
											className='flex flex-wrap items-center gap-x-3 gap-y-0.5 rounded-lg border border-border/70 px-3 py-1.5 text-sm'
										>
											<a
												href={pasteUrl}
												target='_blank'
												rel='noreferrer'
												className='min-w-0 truncate font-mono text-xs text-link hover:underline'
											>
												{pasteUrl.replace(/^https?:\/\//, '')}
											</a>
											<span className='text-xs text-danger'>{reason}</span>
										</li>
									))}
								</ul>
							</div>
						)}

						<DialogFooter>
							<Button type='submit' variant='primary' disabled={importPastes.isPending || !found}>
								{importPastes.isPending && <Spinner className='text-white' />}
								{found ? `Add ${teamCount(found)}` : 'Add the teams'}
							</Button>
						</DialogFooter>
					</form>
				</FormProvider>
			</DialogContent>
		</Dialog>
	);
};
