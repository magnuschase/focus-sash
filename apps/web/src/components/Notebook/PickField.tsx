'use client';

import type { GamePickInput } from '@focus-sash/contracts';
import { FormFieldWrapperRHF, NumberInput, PokemonSprite, Toggle, cn } from '@focus-sash/ui';
import { useController, useFormContext, type FieldValues, type Path } from 'react-hook-form';
import type { INotebookMon } from './NotebookMon.interface';

const MAX_PICKS = 4;
const LEADS = 2;

/**
 * One side's picks in a game, chosen in order out of a six: tapping a Pokémon adds it (the first
 * two lead, the next two go in the back), tapping it again takes it out. Then one of them can be
 * marked as the mega evolution, with the turn it happened.
 */
export const PickField = <TFieldValues extends FieldValues>({
	name,
	label,
	mons,
	emptyHint,
}: {
	name: Path<TFieldValues>;
	label: string;
	/** The six to pick from. */
	mons: INotebookMon[];
	/** Shown when there is no six to pick from. */
	emptyHint: string;
}) => {
	const { control } = useFormContext<TFieldValues>();
	const { field, fieldState } = useController({ name, control });
	const picks = (field.value as GamePickInput[] | undefined) ?? [];
	// Picks the six no longer has (e.g. after a slot changed) stay visible, so they can be removed.
	const offered = [
		...mons,
		...picks
			.filter((pick) => !mons.some((mon) => mon.speciesId === pick.speciesId))
			.map((pick) => ({ speciesId: pick.speciesId, name: pick.speciesId, spriteId: null })),
	];
	const nameOf = (speciesId: string) =>
		offered.find((mon) => mon.speciesId === speciesId)?.name ?? speciesId;
	const orderOf = (speciesId: string) => picks.findIndex((pick) => pick.speciesId === speciesId);
	const mega = picks.find((pick) => pick.megaEvolved);
	const change = (next: GamePickInput[]) => {
		field.onChange(next);
		field.onBlur();
	};
	const toggle = (speciesId: string) =>
		change(
			orderOf(speciesId) === -1
				? [...picks, { speciesId, megaEvolved: false, megaTurn: null }]
				: picks.filter((pick) => pick.speciesId !== speciesId)
		);
	// One mega evolution per side: marking one unmarks the others.
	const toggleMega = (speciesId: string) =>
		change(
			picks.map((pick) =>
				pick.speciesId === speciesId && !pick.megaEvolved
					? { ...pick, megaEvolved: true }
					: { ...pick, megaEvolved: false, megaTurn: null }
			)
		);

	return (
		<FormFieldWrapperRHF
			name={name}
			label={label}
			labelRight='1–2 lead · 3–4 back'
			fieldState={fieldState}
		>
			{offered.length ? (
				<div role='group' aria-label={label} className='flex flex-wrap gap-1.5'>
					{offered.map((mon) => {
						const order = orderOf(mon.speciesId);
						const picked = order !== -1;
						return (
							<button
								key={mon.speciesId}
								type='button'
								aria-pressed={picked}
								aria-label={picked ? `${mon.name}, pick ${order + 1}` : `Pick ${mon.name}`}
								title={mon.name}
								disabled={!picked && picks.length >= MAX_PICKS}
								onClick={() => toggle(mon.speciesId)}
								className={cn(
									'relative flex size-12 items-center justify-center rounded-lg border border-border bg-background transition-colors',
									'hover:border-accent/60 disabled:opacity-35',
									picked && 'border-accent bg-accent-muted'
								)}
							>
								{mon.spriteId ? (
									<PokemonSprite spriteId={mon.spriteId} name={mon.name} size={40} />
								) : (
									<span className='px-1 text-[0.6rem] leading-tight text-muted'>{mon.name}</span>
								)}
								{picked && (
									<span
										aria-hidden
										className={cn(
											'absolute -top-1.5 -left-1.5 flex size-5 items-center justify-center rounded-full font-mono text-[0.65rem] text-white',
											order < LEADS ? 'bg-accent' : 'bg-border-strong'
										)}
									>
										{order + 1}
									</span>
								)}
							</button>
						);
					})}
				</div>
			) : (
				<p className='text-xs text-subtle'>{emptyHint}</p>
			)}
			{picks.length > 0 && (
				<div className='flex flex-wrap items-center gap-2'>
					<span className='text-xs text-muted'>Mega</span>
					{picks.map((pick) => (
						<Toggle
							key={pick.speciesId}
							size='sm'
							variant='outline'
							pressed={pick.megaEvolved}
							onPressedChange={() => toggleMega(pick.speciesId)}
							aria-label={`${nameOf(pick.speciesId)} mega evolved`}
						>
							{nameOf(pick.speciesId)}
						</Toggle>
					))}
					{mega && (
						<NumberInput
							aria-label='Turn it mega evolved'
							placeholder='turn'
							value={mega.megaTurn}
							min={1}
							max={99}
							className='h-8 w-28'
							onChange={(turn) =>
								change(picks.map((pick) => (pick.megaEvolved ? { ...pick, megaTurn: turn } : pick)))
							}
						/>
					)}
				</div>
			)}
		</FormFieldWrapperRHF>
	);
};
