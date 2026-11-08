'use client';

import { MOVES, type ICalcMove, type MoveCategory } from '@focus-sash/calc';
import { Combobox, cn } from '@focus-sash/ui';
import { CALC_OPTIONS } from '@/lib/calc/calcOptions';
import { CalcNumber } from './CalcNumber';
import { CalcSelect } from './CalcSelect';
import { CalcToggle } from './CalcToggle';
import { MoveCategoryIcon } from './MoveCategoryIcon';

const MAX_POWER = 999;
/** Narrow controls: every move has to fit on one row. */
const COMPACT = 'shrink-0 gap-0.5 px-1.5 text-xs [&_svg]:size-3';
const NEXT_CATEGORY: Record<MoveCategory, MoveCategory> = {
	Physical: 'Special',
	Special: 'Status',
	Status: 'Physical',
};

const hitOptions = (range: number[]) =>
	Array.from({ length: (range[1] ?? 1) - (range[0] ?? 1) + 1 }, (_, index) => {
		const hits = (range[0] ?? 1) + index;
		return { value: String(hits), label: `${hits}x` };
	});

/** One of a Pokémon's four moves, with what can be changed about it. */
export const MoveRow = ({
	slot,
	move,
	opponentMoves,
	onSelect,
	onChange,
}: {
	slot: number;
	move: ICalcMove;
	opponentMoves: ICalcMove[];
	onSelect: (name: string) => void;
	onChange: (patch: Partial<ICalcMove>) => void;
}) => {
	const data = MOVES[move.name];
	const range = Array.isArray(data?.hitRange) && data.hitRange.length === 2 ? data.hitRange : null;
	const name = `Move ${slot + 1}`;

	return (
		<div role='group' aria-label={name} className='flex items-center gap-1'>
			<Combobox
				aria-label={name}
				size='sm'
				modal
				className='min-w-0 flex-1 text-xs data-[size=sm]:px-2'
				options={CALC_OPTIONS.moves}
				value={move.name}
				onChange={(value) => {
					if (value) {
						onSelect(value);
					}
				}}
			/>
			<CalcNumber
				label={`${name} base power`}
				className='w-10 shrink-0 px-0.5 text-xs [appearance:textfield] [&::-webkit-inner-spin-button]:appearance-none [&::-webkit-outer-spin-button]:appearance-none'
				value={move.bp}
				min={0}
				max={MAX_POWER}
				onChange={(bp) => onChange({ bp })}
			/>
			<CalcSelect
				label={`${name} type`}
				className={cn(COMPACT, 'w-[4.75rem]')}
				value={move.type}
				options={CALC_OPTIONS.types}
				onChange={(type) => onChange({ type })}
			/>
			<button
				type='button'
				aria-label={`${name} category: ${move.category}`}
				title={`${move.category} (click to change)`}
				className='flex size-8 shrink-0 items-center justify-center rounded-lg border border-border bg-background transition-colors hover:bg-surface-raised'
				onClick={() => onChange({ category: NEXT_CATEGORY[move.category] })}
			>
				<MoveCategoryIcon category={move.category} />
			</button>
			<CalcToggle
				label={`${name} critical hit`}
				className='min-w-0 shrink-0 px-1.5'
				pressed={move.isCrit}
				onChange={(isCrit) => onChange({ isCrit })}
			>
				Crit
			</CalcToggle>
			{range && (
				<CalcSelect
					label={`${name} hits`}
					className={cn(COMPACT, 'w-11')}
					value={String(move.hits)}
					options={hitOptions(range)}
					onChange={(hits) => onChange({ hits: Number(hits) })}
				/>
			)}
			{data?.canDouble && (
				<CalcToggle
					label={`${name} doubled power`}
					className='min-w-0 shrink-0 px-1.5'
					pressed={move.isDouble}
					onChange={(isDouble) => onChange({ isDouble })}
				>
					2x
				</CalcToggle>
			)}
			{data?.linearAddBP !== undefined && (
				<CalcSelect
					label={`${name} times the effect happened`}
					className={cn(COMPACT, 'w-11')}
					value={String(move.timesAffected)}
					options={CALC_OPTIONS.effectTimes}
					onChange={(times) => onChange({ timesAffected: Number(times) })}
				/>
			)}
			{data?.usesOppMoves && (
				<CalcSelect
					label={`${name} answers`}
					className={cn(COMPACT, 'w-20')}
					value={String(move.usedOppMoveIndex)}
					options={opponentMoves.map((opponentMove, index) => ({
						value: String(index),
						label: opponentMove.name,
					}))}
					onChange={(index) => onChange({ usedOppMoveIndex: Number(index) })}
				/>
			)}
		</div>
	);
};
