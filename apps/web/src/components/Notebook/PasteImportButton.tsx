'use client';

import type { ParsedPaste } from '@focus-sash/contracts';
import { useParsePaste } from '@focus-sash/hooks';
import {
	Button,
	Popover,
	PopoverContent,
	PopoverTrigger,
	Spinner,
	TextareaFormField,
} from '@focus-sash/ui';
import { ClipboardPaste } from 'lucide-react';
import { useState } from 'react';

const PASTE_LINK = /^https?:\/\/pokepast\.es\/\S+$/;

/**
 * Reads a six from a pokepast.es link or Showdown export text, by default the opponent's (e.g.
 * their open team sheet): species, items, abilities, natures and moves. `onImport` also gets the
 * link, if it was one.
 */
export const PasteImportButton = ({
	id,
	label = 'Import pokepaste',
	textLabel = 'Their team: a pokepast.es link or the export text',
	submitLabel = 'Fill the opponent team',
	size,
	onImport,
}: {
	id?: string;
	label?: string;
	textLabel?: string;
	submitLabel?: string;
	size?: 'sm';
	onImport: (paste: ParsedPaste, pasteUrl: string | null) => void;
}) => {
	const [open, setOpen] = useState(false);
	const [text, setText] = useState('');
	const parsePaste = useParsePaste();
	const input = text.trim();

	const submit = async () => {
		const pasteUrl = PASTE_LINK.test(input) ? input : null;
		const paste = await parsePaste.mutateAsync(pasteUrl ? { pasteUrl } : { pasteText: input });
		onImport(paste, pasteUrl);
		setText('');
		setOpen(false);
	};

	return (
		<Popover open={open} onOpenChange={setOpen}>
			<PopoverTrigger asChild>
				<Button id={id} type='button' variant='outline' size={size}>
					<ClipboardPaste aria-hidden />
					{label}
				</Button>
			</PopoverTrigger>
			<PopoverContent align='end' className='flex w-96 flex-col gap-3'>
				<TextareaFormField
					// Its own id: the button may carry the field's, for the label beside it.
					name={`${id ?? 'opponentPaste'}Text`}
					label={textLabel}
					rows={6}
					value={text}
					onChange={setText}
					placeholder='https://pokepast.es/…'
					error={null}
				/>
				<Button
					type='button'
					variant='primary'
					className='self-end'
					disabled={!input || parsePaste.isPending}
					onClick={() => {
						submit().catch(() => undefined);
					}}
				>
					{parsePaste.isPending && <Spinner className='text-white' />}
					{submitLabel}
				</Button>
			</PopoverContent>
		</Popover>
	);
};
