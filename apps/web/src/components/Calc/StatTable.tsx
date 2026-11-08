'use client';

import {
	BATTLE_STATS,
	STAT_NAMES,
	STAT_POINT_LIMITS,
	computeStat,
	maxHpOf,
	type BattleStat,
	type ICalcPokemon,
	type StatName,
} from '@focus-sash/calc';
import { cn } from '@focus-sash/ui';
import { CALC_OPTIONS } from '@/lib/calc/calcOptions';
import { CalcNumber } from './CalcNumber';
import { CalcSelect } from './CalcSelect';

const LABELS: Record<StatName, string> = {
	hp: 'HP',
	at: 'Attack',
	df: 'Defense',
	sa: 'Sp. Atk',
	sd: 'Sp. Def',
	sp: 'Speed',
};
const MAX_BASE = 255;

/** Base stats, Stat Points, totals and boosts. */
export const StatTable = ({
	pokemon,
	finalSpeed,
	onStat,
	onBoost,
}: {
	pokemon: ICalcPokemon;
	finalSpeed: number;
	onStat: (kind: 'base' | 'sps', stat: StatName, value: number) => void;
	onBoost: (stat: BattleStat, boost: number) => void;
}) => {
	const used = STAT_NAMES.reduce((total, stat) => total + pokemon.sps[stat], 0);
	const left = STAT_POINT_LIMITS.total - used;
	const totalOf = (stat: StatName) =>
		stat === 'hp'
			? maxHpOf(pokemon)
			: computeStat(pokemon.base[stat], pokemon.sps[stat], pokemon.nature, stat);

	return (
		<table className='w-full border-separate border-spacing-y-1 text-sm'>
			<thead>
				<tr className='font-mono text-xs text-muted'>
					<th aria-label='Stat' />
					<th className='font-normal'>Base</th>
					<th className='font-normal'>SPs</th>
					<th className='font-normal'>Total</th>
					<th className='font-normal'>Boost</th>
				</tr>
			</thead>
			<tbody>
				{STAT_NAMES.map((stat) => {
					const battleStat = BATTLE_STATS.find((candidate) => candidate === stat);
					return (
						<tr key={stat}>
							<th scope='row' className='pr-2 text-left font-normal whitespace-nowrap'>
								{LABELS[stat]}
							</th>
							<td className='px-0.5'>
								<CalcNumber
									label={`${LABELS[stat]} base`}
									value={pokemon.base[stat]}
									min={1}
									max={MAX_BASE}
									onChange={(value) => onStat('base', stat, value)}
								/>
							</td>
							<td className='px-0.5'>
								<CalcNumber
									label={`${LABELS[stat]} Stat Points`}
									value={pokemon.sps[stat]}
									min={0}
									max={STAT_POINT_LIMITS.perStat}
									onChange={(value) => onStat('sps', stat, value)}
								/>
							</td>
							<td className='px-1 text-center font-mono'>{totalOf(stat)}</td>
							<td className='px-0.5'>
								{battleStat && (
									<CalcSelect
										label={`${LABELS[stat]} boost`}
										value={String(pokemon.boosts[battleStat])}
										options={CALC_OPTIONS.boosts}
										onChange={(boost) => onBoost(battleStat, Number(boost))}
									/>
								)}
							</td>
						</tr>
					);
				})}
				<tr className='font-mono text-xs text-muted'>
					<td colSpan={2} className='pt-1'>
						{`Speed in play: ${finalSpeed}`}
					</td>
					<td colSpan={3} className='pt-1 text-right'>
						<span className={cn(left < 0 && 'text-danger')}>
							{`${used} / ${STAT_POINT_LIMITS.total} SPs, ${left} left`}
						</span>
					</td>
				</tr>
			</tbody>
		</table>
	);
};
