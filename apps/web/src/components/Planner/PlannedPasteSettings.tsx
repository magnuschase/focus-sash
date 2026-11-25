'use client';

import { useParsePaste, usePokepaste, useUploadPlannedPaste } from '@focus-sash/hooks';
import { Button, FormFieldWrapper, Input, Spinner, toast } from '@focus-sash/ui';
import { ExternalLink, Upload } from 'lucide-react';
import { useState } from 'react';
import { useFormContext, useWatch } from 'react-hook-form';
import { copyToClipboard } from '@/lib/copyToClipboard';
import { isSameOpponentTeam } from '@/lib/isSameOpponentTeam';
import { opponentTeamFromPaste } from '@/lib/opponentTeamFromPaste';
import { POKEPASTE_LINK } from '@/lib/pokepasteLink';
import type { PlannedOpponentFormValues } from '@/lib/schemas/planner/plannedOpponentForm.schema';
import { toOpponentTeamInput } from '@/lib/toOpponentTeamInput';
import { withHttps } from '@/lib/withHttps';
import { useShowdownName } from '../Teams/useShowdownName';

/**
 * The link field: a pokepast.es link fills the six from that paste, an emptied field drops the
 * link and keeps the six. Keyed by the link, so it starts over from a new one.
 */
const PasteLinkField = ({
	pasteUrl,
	pending,
	onLoad,
	onRemove,
}: {
	pasteUrl: string | null;
	pending: boolean;
	onLoad: (link: string) => void;
	onRemove: () => void;
}) => {
	const [link, setLink] = useState(pasteUrl ?? '');
	const typed = link.trim();
	const invalid = Boolean(typed) && !POKEPASTE_LINK.test(typed);
	const removing = !typed && Boolean(pasteUrl);
	const apply = () => {
		if (removing) {
			onRemove();
		} else if (typed && !invalid) {
			onLoad(withHttps(typed));
		}
	};

	return (
		<div className='grid gap-3 sm:grid-cols-[minmax(0,1fr)_auto] sm:items-start'>
			<FormFieldWrapper
				name='plannedPasteUrl'
				label='Pokepaste link'
				error={invalid ? 'Paste a pokepast.es link' : null}
			>
				<Input
					id='plannedPasteUrl'
					placeholder='https://pokepast.es/…'
					autoComplete='off'
					aria-invalid={invalid}
					value={link}
					onChange={(event) => setLink(event.target.value)}
					// Enter applies the link here instead of saving the whole form.
					onKeyDown={(event) => {
						if (event.key === 'Enter') {
							event.preventDefault();
							apply();
						}
					}}
				/>
			</FormFieldWrapper>
			<Button
				type='button'
				variant='outline'
				className='sm:mt-6'
				disabled={pending || invalid || (!typed && !pasteUrl)}
				onClick={apply}
			>
				{pending && <Spinner />}
				{removing ? 'Remove the link' : 'Load the six'}
			</Button>
		</div>
	);
};

/**
 * An opposing team's pokepaste in its editor, as the members tab keeps a team's: its link (loading
 * one fills the six from it), whether the six changed since that paste, and the six to upload as a
 * new one. All of it changes the form: saving keeps it.
 */
export const PlannedPasteSettings = ({ teamId }: { teamId: string }) => {
	const { control, getValues, setValue } = useFormContext<PlannedOpponentFormValues>();
	const [pasteUrl, opponentTeam] = useWatch({ control, name: ['pasteUrl', 'opponentTeam'] });
	const linked = usePokepaste(pasteUrl);
	const parsePaste = useParsePaste();
	const upload = useUploadPlannedPaste();
	const showdownName = useShowdownName();
	const changed = linked.data
		? !isSameOpponentTeam(opponentTeamFromPaste(linked.data), opponentTeam)
		: false;

	const load = async (link: string) => {
		try {
			const paste = await parsePaste.mutateAsync({ pasteUrl: link });
			setValue('opponentTeam', opponentTeamFromPaste(paste), { shouldDirty: true });
			setValue('pasteUrl', link, { shouldDirty: true });
			toast.success(
				`Took the six from the paste (${paste.members.length} Pokémon): save to keep it`
			);
		} catch {
			// useParsePaste shows the error.
		}
	};

	const uploadSix = async () => {
		const members = toOpponentTeamInput(getValues('opponentTeam'));
		if (!members.length) {
			toast.error('Add a Pokémon of their team first');
			return;
		}
		try {
			const { url } = await upload.mutateAsync({
				teamId,
				name: getValues('name').trim() || 'Opponent team',
				...(showdownName && { author: showdownName }),
				opponentTeam: members,
			});
			setValue('pasteUrl', url, { shouldDirty: true });
			toast.success('Uploaded: save the team to keep the new link', {
				action: {
					label: 'Copy link',
					onClick: () => {
						copyToClipboard(url, 'the link').catch(() => undefined);
					},
				},
			});
		} catch {
			// useUploadPlannedPaste shows the error.
		}
	};

	const status = () => {
		if (!pasteUrl) {
			return 'No pokepast.es link yet: upload their six to get one, or load the six from a link.';
		}
		if (linked.isPending) {
			return 'Reading the paste…';
		}
		return linked.isError
			? 'The paste could not be read, so whether the six changed since it is not known.'
			: 'The six match this paste.';
	};

	return (
		<section aria-label='Pokepaste' className='flex flex-col gap-3'>
			<PasteLinkField
				key={pasteUrl ?? ''}
				pasteUrl={pasteUrl}
				pending={parsePaste.isPending}
				onLoad={(link) => {
					load(link).catch(() => undefined);
				}}
				onRemove={() => setValue('pasteUrl', null, { shouldDirty: true })}
			/>
			{changed ? (
				<div
					role='status'
					className='flex flex-wrap items-center justify-between gap-3 rounded-lg border border-palette-amber/40 bg-palette-amber/10 px-4 py-3 text-sm'
				>
					<span>Their sets have changed since this paste.</span>
					<Button
						type='button'
						size='sm'
						variant='primary'
						disabled={upload.isPending}
						onClick={() => {
							uploadSix().catch(() => undefined);
						}}
					>
						{upload.isPending ? <Spinner className='text-white' /> : <Upload aria-hidden />}
						Upload as a new paste
					</Button>
				</div>
			) : (
				<p className='text-sm text-muted'>{status()}</p>
			)}
			<div className='flex flex-wrap gap-2'>
				{!changed && (
					<Button
						type='button'
						size='sm'
						variant='ghost'
						disabled={upload.isPending}
						onClick={() => {
							uploadSix().catch(() => undefined);
						}}
					>
						{upload.isPending ? <Spinner /> : <Upload aria-hidden />}
						Upload to PokePaste
					</Button>
				)}
				{pasteUrl && (
					<Button asChild size='sm' variant='ghost'>
						<a href={pasteUrl} target='_blank' rel='noreferrer'>
							<ExternalLink aria-hidden />
							Open the paste
						</a>
					</Button>
				)}
			</div>
		</section>
	);
};
