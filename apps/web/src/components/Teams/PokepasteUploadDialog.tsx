'use client';

import {
	POKEPASTE_FIELD_MAX_LENGTH,
	TEAM_SHEET,
	type Team,
	type TeamSheet,
} from '@focus-sash/contracts';
import { useUploadPokepaste } from '@focus-sash/hooks';
import {
	Button,
	Dialog,
	DialogContent,
	DialogDescription,
	DialogFooter,
	DialogHeader,
	DialogTitle,
	DialogTrigger,
	InputFormFieldRHF,
	Spinner,
	ToggleGroupFormFieldRHF,
} from '@focus-sash/ui';
import { zodResolver } from '@hookform/resolvers/zod';
import { Copy, ExternalLink } from 'lucide-react';
import { useState, type ReactNode } from 'react';
import { FormProvider, useForm, useWatch } from 'react-hook-form';
import { copyToClipboard } from '@/lib/copyToClipboard';
import {
	PokepasteUploadFormSchema,
	type PokepasteUploadFormValues,
} from '@/lib/schemas/teams/pokepasteUploadForm.schema';
import { useShowdownName } from './useShowdownName';

const SHEET_OPTIONS = [
	{ value: TEAM_SHEET.Closed, label: 'Closed team sheet' },
	{ value: TEAM_SHEET.Open, label: 'Open team sheet' },
];

const SHEET_DESCRIPTION: Record<TeamSheet, string> = {
	closed:
		'Every set in full, with natures, Stat Points and IVs. The team will link to the new paste, and so will its VS Recorder export.',
	open: 'What opponents may see: items, abilities and moves, without natures, Stat Points or IVs. The team keeps its link.',
};

/** The paste an upload made, and which sheet it is. */
interface IUploadResult {
	url: string;
	sheet: TeamSheet;
}

/**
 * Uploads the team to pokepast.es, opened by `children`: as a closed team sheet (which becomes the
 * team's link) or an open one for opponents. Then the new paste's link to open or copy.
 */
export const PokepasteUploadDialog = ({ team, children }: { team: Team; children: ReactNode }) => {
	const [open, setOpen] = useState(false);
	const [result, setResult] = useState<IUploadResult | null>(null);
	const uploadPokepaste = useUploadPokepaste();
	const showdownName = useShowdownName();
	const form = useForm<PokepasteUploadFormValues>({
		resolver: zodResolver(PokepasteUploadFormSchema),
		// The author is the user's Showdown name once it loads, unless they typed one already.
		values: { sheet: TEAM_SHEET.Closed, author: showdownName },
		resetOptions: { keepDirtyValues: true },
	});
	const sheet = useWatch({ control: form.control, name: 'sheet' });

	const onSubmit = async ({ sheet: chosen, author }: PokepasteUploadFormValues) => {
		try {
			const { url } = await uploadPokepaste.mutateAsync({
				teamId: team.id,
				upload: { sheet: chosen, ...(author && { author }) },
			});
			setResult({ url, sheet: chosen });
		} catch {
			// useUploadPokepaste shows the error.
		}
	};

	return (
		<Dialog
			open={open}
			onOpenChange={(next) => {
				setOpen(next);
				if (!next) {
					form.reset();
					setResult(null);
				}
			}}
		>
			<DialogTrigger asChild>{children}</DialogTrigger>
			<DialogContent>
				<DialogHeader>
					<DialogTitle>upload to pokepaste</DialogTitle>
					<DialogDescription>
						A new paste on pokepast.es titled after the team. Anyone with its link can see it.
					</DialogDescription>
				</DialogHeader>
				<FormProvider {...form}>
					<form className='flex flex-col gap-5' onSubmit={form.handleSubmit(onSubmit)} noValidate>
						<ToggleGroupFormFieldRHF<PokepasteUploadFormValues>
							name='sheet'
							label='Team sheet'
							options={SHEET_OPTIONS}
							description={SHEET_DESCRIPTION[sheet]}
						/>
						<InputFormFieldRHF<PokepasteUploadFormValues>
							name='author'
							label='Author'
							description='Shown as "by …" on the paste. Leave it empty to stay anonymous.'
							maxLength={POKEPASTE_FIELD_MAX_LENGTH}
						/>
						{result && (
							<div
								role='status'
								className='flex flex-col gap-1 rounded-lg border border-border px-4 py-3 text-sm'
							>
								<a
									href={result.url}
									target='_blank'
									rel='noreferrer'
									className='inline-flex items-center gap-1.5 font-mono text-link hover:underline'
								>
									<ExternalLink aria-hidden className='size-4' />
									{result.url}
								</a>
								<p className='text-muted'>
									{result.sheet === TEAM_SHEET.Closed
										? 'The team links to it now.'
										: 'Share it with your opponent.'}
								</p>
							</div>
						)}
						<DialogFooter>
							{result && (
								<Button
									type='button'
									variant='ghost'
									onClick={() => {
										copyToClipboard(result.url, 'the link').catch(() => undefined);
									}}
								>
									<Copy aria-hidden />
									Copy link
								</Button>
							)}
							<Button type='submit' variant='primary' disabled={uploadPokepaste.isPending}>
								{uploadPokepaste.isPending && <Spinner className='text-white' />}
								Upload
							</Button>
						</DialogFooter>
					</form>
				</FormProvider>
			</DialogContent>
		</Dialog>
	);
};
