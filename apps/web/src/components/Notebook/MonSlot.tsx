'use client';

import { Button, PokemonSprite, Popover, PopoverContent, PopoverTrigger, cn } from '@focus-sash/ui';
import { Plus } from 'lucide-react';
import { useState } from 'react';
import type { INotebookMon } from './NotebookMon.interface';

/**
 * A box for one Pokémon, e.g. a lead or the mega evolution: tapping it opens the Pokémon it can be
 * (`options`), `taken` ones greyed out, and a way to empty it.
 */
export const MonSlot = ({
	label,
	value,
	options,
	taken = [],
	emptyHint,
	mega = false,
	onChange,
}: {
	label: string;
	value: INotebookMon | null;
	options: INotebookMon[];
	taken?: string[];
	/** Shown when there is nothing to pick. */
	emptyHint: string;
	/** The mega evolution's box: an accent ring when it is filled. */
	mega?: boolean;
	onChange: (speciesId: string) => void;
}) => {
	const [open, setOpen] = useState(false);
	const pick = (speciesId: string) => {
		onChange(speciesId);
		setOpen(false);
	};

	return (
		<Popover open={open} onOpenChange={setOpen}>
			<PopoverTrigger asChild>
				<button
					type='button'
					aria-label={value ? `${label}: ${value.name}` : label}
					title={value?.name ?? label}
					className={cn(
						'flex size-12 shrink-0 items-center justify-center rounded-lg border border-border bg-background transition-colors hover:border-accent/60',
						value && mega && 'border-accent-soft ring-1 ring-accent-soft'
					)}
				>
					{value?.spriteId && (
						<PokemonSprite spriteId={value.spriteId} name={value.name} size={40} />
					)}
					{value && !value.spriteId && (
						<span className='px-1 text-[0.6rem] leading-tight text-muted'>{value.name}</span>
					)}
					{!value && <Plus aria-hidden className='size-4 text-subtle' />}
				</button>
			</PopoverTrigger>
			<PopoverContent align='start' className='flex w-auto max-w-72 flex-col gap-2 p-2'>
				{options.length ? (
					<div role='group' aria-label={label} className='grid grid-cols-3 gap-1.5'>
						{options.map((mon) => (
							<button
								key={mon.speciesId}
								type='button'
								aria-pressed={mon.speciesId === value?.speciesId}
								disabled={taken.includes(mon.speciesId) && mon.speciesId !== value?.speciesId}
								onClick={() => pick(mon.speciesId)}
								className='flex flex-col items-center gap-0.5 rounded-md p-1.5 text-[0.65rem] text-muted hover:bg-border aria-pressed:bg-accent-muted aria-pressed:text-foreground disabled:opacity-30'
							>
								{mon.spriteId ? (
									<PokemonSprite spriteId={mon.spriteId} name={mon.name} size={40} />
								) : (
									<span className='flex size-10 items-center'>{mon.name}</span>
								)}
								<span className='max-w-16 truncate'>{mon.name}</span>
							</button>
						))}
					</div>
				) : (
					<p className='max-w-56 px-1 py-2 text-xs text-subtle'>{emptyHint}</p>
				)}
				{value && (
					<Button type='button' size='sm' variant='ghost' onClick={() => pick('')}>
						Empty this box
					</Button>
				)}
			</PopoverContent>
		</Popover>
	);
};
