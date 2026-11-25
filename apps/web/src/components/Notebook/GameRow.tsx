'use client';

import { HttpUrlSchema } from '@focus-sash/contracts';
import {
	FieldError,
	InputFormFieldRHF,
	TextareaFormFieldRHF,
	ToggleGroup,
	ToggleGroupItem,
} from '@focus-sash/ui';
import { ExternalLink, MonitorPlay, Swords } from 'lucide-react';
import { Controller, useFormContext, useWatch } from 'react-hook-form';
import type { MatchNotebookFormValues } from '@/lib/schemas/matches/matchNotebookForm.schema';
import { GameCalcDialog } from './GameCalcDialog';
import type { INotebookMon } from './NotebookMon.interface';
import { SideFields } from './SideFields';

const link = 'inline-flex items-center gap-1.5 text-xs text-link hover:underline';

/**
 * One game: its result, its Showdown replay or a video of it, what both sides brought (with their
 * megas) and the notes on it. A game without a replay can link a recording instead, e.g. on YouTube.
 */
export const GameRow = ({
	index,
	teamId,
	teamSix,
	theirSix,
	canMegaEvolve,
	replayUrl,
}: {
	index: number;
	teamId: string;
	teamSix: INotebookMon[];
	theirSix: INotebookMon[];
	/** Whether a Pokémon of that side holds its mega stone. */
	canMegaEvolve: { self: (mon: INotebookMon) => boolean; opponent: (mon: INotebookMon) => boolean };
	/** The game's Showdown replay, when it was imported from one. */
	replayUrl: string | null;
}) => {
	const { control } = useFormContext<MatchNotebookFormValues>();
	const videoUrl = useWatch({ control, name: `games.${index}.videoUrl` }).trim();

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
				{replayUrl && (
					<a href={replayUrl} target='_blank' rel='noreferrer' className={link}>
						<Swords aria-hidden className='size-3.5' />
						Replay
						<ExternalLink aria-hidden className='size-3' />
					</a>
				)}
				{videoUrl && HttpUrlSchema.safeParse(videoUrl).success && (
					<a href={videoUrl} target='_blank' rel='noreferrer' className={link}>
						<MonitorPlay aria-hidden className='size-3.5' />
						Video
						<ExternalLink aria-hidden className='size-3' />
					</a>
				)}
				<GameCalcDialog index={index} teamId={teamId} />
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
			<div className='flex min-w-0 flex-col gap-4'>
				<TextareaFormFieldRHF<MatchNotebookFormValues>
					name={`games.${index}.notes`}
					label='Notes'
					placeholder='Key turns, calcs, speed tiers…'
					rows={6}
				/>
				{/* A replay is the game itself: a video is offered for games without one. */}
				{(!replayUrl || videoUrl) && (
					<InputFormFieldRHF<MatchNotebookFormValues>
						name={`games.${index}.videoUrl`}
						label='Video'
						type='url'
						placeholder='A recording of the game, e.g. on YouTube'
						autocomplete={false}
					/>
				)}
			</div>
		</section>
	);
};
