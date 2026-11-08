'use client';

import { MOVES, type ICalcMove, type MoveCategory } from '@focus-sash/calc';
import { Combobox } from '@focus-sash/ui';
import { CALC_OPTIONS } from '@/lib/calc/calcOptions';
import { CalcNumber } from './CalcNumber';
import { CalcSelect } from './CalcSelect';
import { CalcToggle } from './CalcToggle';

const MAX_POWER = 999;

const hitOptions = (range: number[]) =>
	Array.from({ length: (range[1] ?? 1) - (range[0] ?? 1) + 1 }, (_, index) => {
		const hits = (range[0] ?? 1) + index;
		return { value: String(hits), label: `${hits} ${hits === 1 ? 'hit' : 'hits'}` };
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
		<div className='flex flex-wrap items-center gap-1'>
			<Combobox
				aria-label={name}
				size='sm'
				className='min-w-0 flex-[1_1_9rem]'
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
				className='w-14'
				value={move.bp}
				min={0}
				max={MAX_POWER}
				onChange={(bp) => onChange({ bp })}
			/>
			<CalcSelect
				label={`${name} type`}
				className='w-24'
				value={move.type}
				options={CALC_OPTIONS.types}
				onChange={(type) => onChange({ type })}
			/>
			<CalcSelect
				label={`${name} category`}
				className='w-24'
				value={move.category}
				options={CALC_OPTIONS.categories}
				onChange={(category) => onChange({ category: category as MoveCategory })}
			/>
			<CalcToggle
				label={`${name} critical hit`}
				pressed={move.isCrit}
				onChange={(isCrit) => onChange({ isCrit })}
			>
				Crit
			</CalcToggle>
			{range && (
				<CalcSelect
					label={`${name} hits`}
					className='w-20'
					value={String(move.hits)}
					options={hitOptions(range)}
					onChange={(hits) => onChange({ hits: Number(hits) })}
				/>
			)}
			{data?.canDouble && (
				<CalcToggle
					label={`${name} doubled power`}
					pressed={move.isDouble}
					onChange={(isDouble) => onChange({ isDouble })}
				>
					2x BP
				</CalcToggle>
			)}
			{data?.linearAddBP !== undefined && (
				<CalcSelect
					label={`${name} times the effect happened`}
					className='w-24'
					value={String(move.timesAffected)}
					options={CALC_OPTIONS.effectTimes}
					onChange={(times) => onChange({ timesAffected: Number(times) })}
				/>
			)}
			{data?.usesOppMoves && (
				<CalcSelect
					label={`${name} answers`}
					className='w-32'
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
