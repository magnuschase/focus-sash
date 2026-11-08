'use client';

import { STAT_POINT_LIMITS } from '@focus-sash/calc';
import { FieldError, Input, cn } from '@focus-sash/ui';
import { Controller, useFormContext } from 'react-hook-form';
import type { OpponentTeamFormValues } from '@/lib/schemas/matches/opponentTeamForm.schema';

const STATS = [
	['hp', 'HP'],
	['atk', 'Atk'],
	['def', 'Def'],
	['spa', 'SpA'],
	['spd', 'SpD'],
	['spe', 'Spe'],
] as const;

/** A Pokémon's Stat Points in a cell of the opponent's grid, with how many are used. */
export const StatPointsCell = ({
	slot,
	name,
	disabled,
}: {
	slot: number;
	name: string;
	disabled: boolean;
}) => {
	const { control } = useFormContext<{ opponentTeam: OpponentTeamFormValues }>();

	return (
		<Controller
			control={control}
			name={`opponentTeam.${slot}.evs`}
			render={({ field, fieldState }) => {
				const points = field.value;
				const used = STATS.reduce((total, [stat]) => total + (points?.[stat] ?? 0), 0);
				return (
					<span className='flex min-w-0 flex-col gap-1'>
						<span className='grid grid-cols-3 gap-1'>
							{STATS.map(([stat, label]) => (
								<span
									key={stat}
									className='flex flex-col items-center font-mono text-[0.65rem] text-muted'
								>
									{label}
									<Input
										type='number'
										min={0}
										max={STAT_POINT_LIMITS.perStat}
										disabled={disabled}
										aria-label={`${label} Stat Points of ${name}`}
										className='h-7 px-0.5 text-center text-xs [appearance:textfield] [&::-webkit-inner-spin-button]:appearance-none [&::-webkit-outer-spin-button]:appearance-none'
										value={points?.[stat] ?? 0}
										onChange={(event) => {
											const typed = Number.parseInt(event.target.value, 10);
											field.onChange({
												hp: 0,
												atk: 0,
												def: 0,
												spa: 0,
												spd: 0,
												spe: 0,
												...points,
												[stat]: Math.min(
													STAT_POINT_LIMITS.perStat,
													Math.max(0, Number.isNaN(typed) ? 0 : typed)
												),
											});
										}}
									/>
								</span>
							))}
						</span>
						<span
							className={cn(
								'text-right font-mono text-[0.65rem] text-muted',
								used > STAT_POINT_LIMITS.total && 'text-danger'
							)}
						>
							{`${used} / ${STAT_POINT_LIMITS.total}`}
						</span>
						{fieldState.error && <FieldError errors={[fieldState.error]} />}
					</span>
				);
			}}
		/>
	);
};
