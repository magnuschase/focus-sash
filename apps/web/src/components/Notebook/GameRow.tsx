'use client';

import type { Team } from '@focus-sash/contracts';
import { FieldError, TextareaFormFieldRHF, ToggleGroup, ToggleGroupItem } from '@focus-sash/ui';
import { Controller, useFormContext } from 'react-hook-form';
import type { MatchNotebookFormValues } from '@/lib/schemas/matches/matchNotebookForm.schema';
import { GameCalcDialog } from './GameCalcDialog';
import type { INotebookMon } from './NotebookMon.interface';
import { SideFields } from './SideFields';

/** One game: its result, what both sides brought (with their megas) and the notes on it. */
export const GameRow = ({
	index,
	team,
	teamSix,
	theirSix,
	canMegaEvolve,
}: {
	index: number;
	team: Team | undefined;
	teamSix: INotebookMon[];
	theirSix: INotebookMon[];
	/** Whether a Pokémon of that side holds its mega stone. */
	canMegaEvolve: { self: (mon: INotebookMon) => boolean; opponent: (mon: INotebookMon) => boolean };
}) => {
	const { control } = useFormContext<MatchNotebookFormValues>();

	return (
		<section
			aria-label={`Game ${index + 1}`}
			className='grid gap-5 border-t border-border/70 pt-6 first:border-t-0 first:pt-0 lg:grid-cols-[6rem_auto_minmax(14rem,1fr)]'
		>
			<div className='flex flex-col gap-2'>
				<span className='font-heading text-lg'>{`game ${index + 1}`}</span>
				<Controller
					control={control}
					name={`games.${index}.result`}
					render={({ field, fieldState }) => (
						<>
							<ToggleGroup
								type='single'
								size='sm'
								variant='outline'
								aria-label={`Result of game ${index + 1}`}
								value={field.value}
								onValueChange={field.onChange}
							>
								<ToggleGroupItem value='WIN' aria-label='Won'>
									W
								</ToggleGroupItem>
								<ToggleGroupItem value='LOSS' aria-label='Lost'>
									L
								</ToggleGroupItem>
							</ToggleGroup>
							{fieldState.error && <FieldError errors={[fieldState.error]} />}
						</>
					)}
				/>
				<GameCalcDialog index={index} team={team} />
			</div>
			<div className='flex min-w-0 flex-col gap-3'>
				<SideFields
					name={`games.${index}.self`}
					whose='your'
					six={teamSix}
					canMegaEvolve={canMegaEvolve.self}
				/>
				<span className='text-xs text-subtle'>vs</span>
				<SideFields
					name={`games.${index}.opponent`}
					whose='their'
					six={theirSix}
					canMegaEvolve={canMegaEvolve.opponent}
				/>
			</div>
			<TextareaFormFieldRHF<MatchNotebookFormValues>
				name={`games.${index}.notes`}
				label='Notes'
				placeholder='Key turns, calcs, speed tiers…'
				rows={6}
			/>
		</section>
	);
};
