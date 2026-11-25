'use client';

import { TEAM_SHEET, type Team } from '@focus-sash/contracts';
import { useReplaceTeamPaste, useUploadPokepaste } from '@focus-sash/hooks';
import { Button, InputFormFieldRHF, Spinner, toast } from '@focus-sash/ui';
import { zodResolver } from '@hookform/resolvers/zod';
import { ClipboardPaste, Copy, ExternalLink, Upload } from 'lucide-react';
import { FormProvider, useForm } from 'react-hook-form';
import { copyToClipboard } from '@/lib/copyToClipboard';
import {
	PasteLinkFormSchema,
	type PasteLinkFormValues,
} from '@/lib/schemas/teams/pasteLinkForm.schema';
import { ImportFromTextDialog } from './ImportFromTextDialog';
import { PokepasteUploadDialog } from './PokepasteUploadDialog';
import { useShowdownName } from './useShowdownName';

/** The link as the API takes it, with its protocol. */
const withProtocol = (link: string) => (/^https?:\/\//i.test(link) ? link : `https://${link}`);

/**
 * The team's paste in its settings: its pokepast.es link (saving another reads the six from it),
 * whether the sets changed since that paste, and the team to copy, import from text or upload.
 */
export const TeamPasteSettings = ({ team }: { team: Team }) => {
	const replacePaste = useReplaceTeamPaste();
	const uploadPokepaste = useUploadPokepaste();
	const showdownName = useShowdownName();
	const form = useForm<PasteLinkFormValues>({
		resolver: zodResolver(PasteLinkFormSchema),
		// `values` keeps the link in sync after the team is refetched.
		values: { pasteUrl: team.pasteUrl ?? '' },
	});

	const onSubmit = async ({ pasteUrl }: PasteLinkFormValues) => {
		try {
			await replacePaste.mutateAsync({
				teamId: team.id,
				paste: { pasteUrl: withProtocol(pasteUrl) },
			});
			toast.success(`${team.name} now has the six of this paste`);
		} catch {
			// useReplaceTeamPaste shows the error.
		}
	};

	/** The sets as they are now, as a new paste that becomes the team's link. */
	const uploadAgain = async () => {
		try {
			const { url } = await uploadPokepaste.mutateAsync({
				teamId: team.id,
				upload: { sheet: TEAM_SHEET.Closed, ...(showdownName && { author: showdownName }) },
			});
			toast.success('Uploaded: the team links to the new paste', {
				action: {
					label: 'Copy link',
					onClick: () => {
						copyToClipboard(url, 'the link').catch(() => undefined);
					},
				},
			});
		} catch {
			// useUploadPokepaste shows the error.
		}
	};

	return (
		<section aria-label='Paste' className='mt-6 flex flex-col gap-4 border-t border-border/70 pt-5'>
			<FormProvider {...form}>
				<form
					className='grid gap-5 sm:grid-cols-[1fr_auto] sm:items-end'
					onSubmit={form.handleSubmit(onSubmit)}
					noValidate
				>
					<InputFormFieldRHF<PasteLinkFormValues>
						name='pasteUrl'
						label='Pokepaste link'
						placeholder='https://pokepast.es/…'
						autocomplete={false}
					/>
					<Button type='submit' disabled={replacePaste.isPending || !form.formState.isDirty}>
						{replacePaste.isPending && <Spinner />}
						Save link
					</Button>
				</form>
			</FormProvider>
			{team.pasteChanged ? (
				<div
					role='status'
					className='flex flex-wrap items-center justify-between gap-3 rounded-lg border border-palette-amber/40 bg-palette-amber/10 px-4 py-3 text-sm'
				>
					<span>Your sets have changed since this paste.</span>
					<Button
						size='sm'
						variant='primary'
						disabled={uploadPokepaste.isPending}
						onClick={() => {
							uploadAgain().catch(() => undefined);
						}}
					>
						{uploadPokepaste.isPending ? (
							<Spinner className='text-white' />
						) : (
							<Upload aria-hidden />
						)}
						Upload as a new paste
					</Button>
				</div>
			) : (
				<p className='text-sm text-muted'>
					{team.pasteUrl
						? 'The team matches this paste.'
						: 'No pokepast.es link yet: the team was imported from text. Upload it to get one.'}
				</p>
			)}
			<div className='flex flex-wrap gap-2'>
				<Button
					size='sm'
					variant='ghost'
					disabled={!team.pasteText}
					onClick={() => {
						copyToClipboard(team.pasteText ?? '', 'the team').catch(() => undefined);
					}}
				>
					<Copy aria-hidden />
					Copy team
				</Button>
				<ImportFromTextDialog team={team}>
					<Button size='sm' variant='ghost'>
						<ClipboardPaste aria-hidden />
						Import from text
					</Button>
				</ImportFromTextDialog>
				<PokepasteUploadDialog team={team}>
					<Button size='sm' variant='ghost'>
						<Upload aria-hidden />
						Upload to PokePaste
					</Button>
				</PokepasteUploadDialog>
				{team.pasteUrl && (
					<Button asChild size='sm' variant='ghost'>
						<a href={team.pasteUrl} target='_blank' rel='noreferrer'>
							<ExternalLink aria-hidden />
							Open the paste
						</a>
					</Button>
				)}
			</div>
		</section>
	);
};
