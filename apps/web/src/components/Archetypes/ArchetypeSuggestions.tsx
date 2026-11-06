'use client';

import type { ArchetypeSuggestion } from '@focus-sash/contracts';
import { useArchetypeSuggestions, useFormats } from '@focus-sash/hooks';
import { Button, MonoLabel, SelectFormField, Spinner } from '@focus-sash/ui';
import { Plus, Sparkles } from 'lucide-react';
import { useState } from 'react';
import { pickDefaultFormatId, toFormatOptions } from '@/lib/formats';
import { MonSprites } from '../Team/MonSprites';

/**
 * Archetypes worth adding, from the user's opponents in a format: pairs of Pokémon they often
 * brought together that no archetype tags yet. Picking one starts the archetype form from it.
 */
export const ArchetypeSuggestions = ({
	onPick,
}: {
	onPick: (suggested: { suggestion: ArchetypeSuggestion; formatId: string }) => void;
}) => {
	const { data: formats = [] } = useFormats();
	const [open, setOpen] = useState(false);
	const [picked, setPicked] = useState<string | null>(null);
	const formatId = picked ?? pickDefaultFormatId(formats);
	const { data, isPending, isError } = useArchetypeSuggestions(formatId, open);

	if (!open) {
		return (
			<Button variant='outline' size='sm' className='self-start' onClick={() => setOpen(true)}>
				<Sparkles aria-hidden />
				Suggest archetypes from my matches
			</Button>
		);
	}
	return (
		<section className='flex flex-col gap-3 rounded-xl border border-border/70 p-4'>
			<div className='flex flex-wrap items-end justify-between gap-3'>
				<span className='flex flex-col gap-1'>
					<MonoLabel>Suggestions</MonoLabel>
					<span className='text-xs text-muted'>
						Pairs your opponents often brought together that no archetype tags yet.
					</span>
				</span>
				<span className='w-full sm:w-56'>
					<SelectFormField
						name='suggestionFormat'
						label='Format'
						options={toFormatOptions(formats)}
						value={formatId}
						onChange={setPicked}
						error={null}
					/>
				</span>
			</div>
			{isPending && <Spinner className='mx-auto size-5' />}
			{isError && <p className='text-sm text-muted'>Suggestions could not be loaded.</p>}
			{data && !data.items.length && (
				<p className='text-sm text-muted'>
					Nothing to suggest: your archetypes tag the pairs you met often, or there are too few
					matches yet.
				</p>
			)}
			<ul className='flex flex-col gap-2'>
				{data?.items.map((suggestion) => (
					<li
						key={suggestion.name}
						className='flex flex-wrap items-center justify-between gap-3 rounded-lg border border-border/70 px-3 py-2'
					>
						<span className='flex min-w-0 flex-wrap items-center gap-3'>
							<MonSprites mons={suggestion.groups.flatMap((group) => group.pokemon)} size={32} />
							<span className='flex flex-col'>
								<span className='font-heading'>{suggestion.name}</span>
								<span className='font-mono text-xs text-muted'>
									{`would tag ${suggestion.matches} of your matches`}
								</span>
							</span>
						</span>
						<Button size='sm' variant='secondary' onClick={() => onPick({ suggestion, formatId })}>
							<Plus aria-hidden />
							Add it
						</Button>
					</li>
				))}
			</ul>
		</section>
	);
};
