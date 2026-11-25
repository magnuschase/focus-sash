'use client';

import { STAT_POINT_LIMITS } from '@focus-sash/calc';
import { Input, cn } from '@focus-sash/ui';

const STATS = [
	['hp', 'HP'],
	['atk', 'Atk'],
	['def', 'Def'],
	['spa', 'SpA'],
	['spd', 'SpD'],
	['spe', 'Spe'],
] as const;

type StatPoints = Record<(typeof STATS)[number][0], number>;

const NO_POINTS: StatPoints = { hp: 0, atk: 0, def: 0, spa: 0, spd: 0, spe: 0 };

/**
 * A Pokémon's Stat Points, one box per stat (each kept within its limit), with how many are used.
 * `wide` puts the six in one row from the sm breakpoint.
 */
export const StatPointsInputs = ({
	value,
	onChange,
	name,
	disabled = false,
	wide = false,
}: {
	value: StatPoints | undefined;
	onChange: (points: StatPoints) => void;
	/** The Pokémon's name, for the boxes' labels. */
	name: string;
	disabled?: boolean;
	wide?: boolean;
}) => {
	const used = STATS.reduce((total, [stat]) => total + (value?.[stat] ?? 0), 0);
	return (
		<span className='flex min-w-0 flex-col gap-1'>
			<span className={cn('grid grid-cols-3 gap-1', wide && 'sm:grid-cols-6 sm:gap-2')}>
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
							value={value?.[stat] ?? 0}
							onChange={(event) => {
								const typed = Number.parseInt(event.target.value, 10);
								onChange({
									...NO_POINTS,
									...value,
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
		</span>
	);
};
