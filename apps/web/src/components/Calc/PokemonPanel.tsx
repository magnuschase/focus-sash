'use client';

import {
	POKEDEX,
	abilityToggleDefault,
	getSetOptions,
	lockedItemOf,
	maxHpOf,
	withAbility,
	withForme,
	withItem,
	withMove,
	withStat,
	type CalcMove,
	type ICalcMove,
	type ICalcPokemon,
} from '@focus-sash/calc';
import type { Team } from '@focus-sash/contracts';
import { Button, Card, CardHeader, CardTitle, Combobox, Label, MonoLabel } from '@focus-sash/ui';
import { Save } from 'lucide-react';
import type { ReactNode } from 'react';
import { CALC_OPTIONS } from '@/lib/calc/calcOptions';
import type { CalcMember } from '@/lib/calc/CalcMember.type';
import { calcMemberValue } from '@/lib/calc/calcMemberValue';
import { MAX_OPPONENT_SLOTS } from '@/lib/calc/MAX_OPPONENT_SLOTS';
import { PasteImportButton } from '../Notebook/PasteImportButton';
import { CalcNumber } from './CalcNumber';
import { CalcSelect } from './CalcSelect';
import { CalcToggle } from './CalcToggle';
import { MoveRow } from './MoveRow';
import type { IOpponentSlotsControls } from './OpponentSlotsControls.interface';
import { OpponentSlots } from './OpponentSlots';
import { StatTable } from './StatTable';
import { TeamSlots } from './TeamSlots';

const SET_OPTIONS = getSetOptions().map(({ value, label }) => ({ value, label }));

const Row = ({ label, children }: { label: string; children: ReactNode }) => (
	<div className='grid grid-cols-[4.5rem_minmax(0,1fr)] items-center gap-2'>
		<Label className='text-xs text-muted'>{label}</Label>
		<div className='flex min-w-0 items-center gap-1'>{children}</div>
	</div>
);

/** One side of the calculator: which Pokémon, its stats and its moves. */
export const PokemonPanel = ({
	title,
	pokemon,
	selection,
	team,
	opponent,
	opponentMembers,
	opponentMoves,
	finalSpeed,
	onChange,
	onPickSet,
}: {
	title: string;
	pokemon: ICalcPokemon;
	selection: string;
	team: Team | null | undefined;
	/** On the opponent's side: its slots replace the user's team, and can be changed. */
	opponent?: IOpponentSlotsControls | undefined;
	/** On the opponent's side of a match: its six, which are the note's to change. */
	opponentMembers?: CalcMember[] | undefined;
	opponentMoves: ICalcMove[];
	finalSpeed: number;
	onChange: (pokemon: ICalcPokemon) => void;
	onPickSet: (value: string) => void;
}) => {
	const maxHp = maxHpOf(pokemon);
	const formes = POKEDEX[pokemon.species]?.formes;
	const lockedItem = lockedItemOf(pokemon);
	const hasToggle = abilityToggleDefault(pokemon.ability) !== null;
	const groups = [
		...(team
			? [
					{
						heading: team.name,
						options: team.members.map((member, index) => ({
							value: calcMemberValue('team', index),
							label: `${member.species.name} (your team)`,
						})),
					},
				]
			: []),
		...(opponent?.slots.length
			? [
					{
						heading: 'Opponent team',
						options: opponent.slots.map(({ id, pokemon: slotted }) => ({
							value: calcMemberValue('opponent', id),
							label: `${slotted.forme} (opponent)`,
						})),
					},
				]
			: []),
		...(opponentMembers?.length
			? [
					{
						heading: 'Opponent team',
						options: opponentMembers.map((member, index) => ({
							value: calcMemberValue('opponent', index),
							label: `${member.species.name} (opponent)`,
						})),
					},
				]
			: []),
		{ heading: 'All sets', options: SET_OPTIONS },
	];
	const changeMove = (slot: number, patch: Partial<ICalcMove>) =>
		onChange({
			...pokemon,
			moves: pokemon.moves.map((move, index) =>
				index === slot ? { ...move, ...patch } : move
			) as CalcMove,
		});

	return (
		<Card className='flex min-w-0 flex-col gap-3 p-4 sm:p-4'>
			<CardHeader className='mb-0 flex-col items-start gap-2'>
				<div className='flex w-full flex-wrap items-center justify-between gap-2'>
					<CardTitle className='text-lg'>{title}</CardTitle>
					{opponent && (
						<span className='flex flex-wrap gap-1'>
							<PasteImportButton
								id='calcOpponentPaste'
								label='Import opponent team'
								size='sm'
								onImport={opponent.onImport}
							/>
							<Button
								type='button'
								variant='outline'
								size='sm'
								disabled={opponent.slots.length >= MAX_OPPONENT_SLOTS}
								title='Save the current Pokémon in a new slot'
								onClick={opponent.onSave}
							>
								<Save aria-hidden />
								Save to slot
							</Button>
						</span>
					)}
				</div>
				{opponent && (
					<OpponentSlots
						slots={opponent.slots}
						selection={selection}
						onPick={onPickSet}
						onOverwrite={opponent.onOverwrite}
						onDelete={opponent.onDelete}
					/>
				)}
				{opponentMembers && (
					<TeamSlots
						label='Opponent team: load a member'
						source='opponent'
						members={opponentMembers}
						selection={selection}
						onPick={onPickSet}
					/>
				)}
				{!opponent && !opponentMembers && team && (
					<TeamSlots
						label={`${team.name}: load a member`}
						members={team.members}
						selection={selection}
						onPick={onPickSet}
					/>
				)}
			</CardHeader>
			<Combobox
				aria-label={`${title} set`}
				size='sm'
				modal
				groups={groups}
				value={selection}
				placeholder={pokemon.forme}
				searchPlaceholder='Search a Pokémon or set…'
				onChange={(value) => {
					if (value) {
						onPickSet(value);
					}
				}}
			/>
			<div className='flex flex-col gap-1.5'>
				<Row label='Type'>
					<CalcSelect
						label={`${title} first type`}
						value={pokemon.type1}
						options={CALC_OPTIONS.types}
						onChange={(type1) => onChange({ ...pokemon, type1 })}
					/>
					<CalcSelect
						label={`${title} second type`}
						value={pokemon.type2 || CALC_OPTIONS.none}
						options={CALC_OPTIONS.secondTypes}
						onChange={(type) =>
							onChange({ ...pokemon, type2: type === CALC_OPTIONS.none ? '' : type })
						}
					/>
				</Row>
				{formes && (
					<Row label='Forme'>
						<CalcSelect
							label={`${title} forme`}
							value={pokemon.forme}
							options={formes.map((value) => ({ value, label: value }))}
							onChange={(forme) => onChange(withForme(pokemon, forme))}
						/>
					</Row>
				)}
			</div>
			<StatTable
				pokemon={pokemon}
				finalSpeed={finalSpeed}
				onStat={(kind, stat, value) => onChange(withStat(pokemon, kind, stat, value))}
				onBoost={(stat, boost) =>
					onChange({ ...pokemon, boosts: { ...pokemon.boosts, [stat]: boost } })
				}
			/>
			<div className='flex flex-col gap-1.5'>
				<Row label='Nature'>
					<CalcSelect
						label={`${title} nature`}
						value={pokemon.nature}
						options={CALC_OPTIONS.natures}
						onChange={(nature) => onChange({ ...pokemon, nature })}
					/>
				</Row>
				<Row label='Ability'>
					<Combobox
						aria-label={`${title} ability`}
						size='sm'
						modal
						className='min-w-0 flex-1'
						options={CALC_OPTIONS.abilities}
						value={pokemon.ability || CALC_OPTIONS.none}
						onChange={(value) =>
							onChange(withAbility(pokemon, !value || value === CALC_OPTIONS.none ? '' : value))
						}
					/>
					{hasToggle && (
						<CalcToggle
							label={`${pokemon.ability} active`}
							pressed={pokemon.abilityOn}
							onChange={(abilityOn) => onChange({ ...pokemon, abilityOn })}
						>
							On
						</CalcToggle>
					)}
					{pokemon.ability === 'Supreme Overlord' && (
						<CalcSelect
							label='Allies down'
							className='w-24'
							value={String(pokemon.supremeOverlord)}
							options={CALC_OPTIONS.supremeOverlord}
							onChange={(down) => onChange({ ...pokemon, supremeOverlord: Number(down) })}
						/>
					)}
					{pokemon.ability === 'Rivalry' && (
						<CalcSelect
							label='Rivalry'
							className='w-32'
							value={pokemon.rivalryGender || 'Off'}
							options={CALC_OPTIONS.rivalry}
							onChange={(gender) =>
								onChange({ ...pokemon, rivalryGender: gender === 'Off' ? '' : gender })
							}
						/>
					)}
				</Row>
				<Row label='Item'>
					<Combobox
						aria-label={`${title} item`}
						size='sm'
						modal
						className='min-w-0 flex-1'
						disabled={lockedItem !== undefined}
						options={CALC_OPTIONS.items}
						value={pokemon.item || CALC_OPTIONS.none}
						onChange={(value) =>
							onChange(withItem(pokemon, !value || value === CALC_OPTIONS.none ? '' : value))
						}
					/>
				</Row>
				<Row label='Status'>
					<CalcSelect
						label={`${title} status`}
						value={pokemon.status}
						options={CALC_OPTIONS.statuses}
						onChange={(status) => onChange({ ...pokemon, status })}
					/>
					{pokemon.status === 'Badly Poisoned' && (
						<CalcSelect
							label='Turns badly poisoned'
							className='w-20'
							value={String(pokemon.toxicCounter)}
							options={CALC_OPTIONS.toxicCounters}
							onChange={(toxicCounter) =>
								onChange({ ...pokemon, toxicCounter: Number(toxicCounter) })
							}
						/>
					)}
				</Row>
				<Row label='Current HP'>
					<CalcNumber
						label={`${title} current HP`}
						className='w-16'
						value={Math.min(pokemon.currentHp, maxHp)}
						min={0}
						max={maxHp}
						onChange={(currentHp) => onChange({ ...pokemon, currentHp })}
					/>
					<MonoLabel>{`/ ${maxHp} (`}</MonoLabel>
					<CalcNumber
						label={`${title} current HP in percent`}
						className='w-16'
						value={Math.floor((100 * Math.min(pokemon.currentHp, maxHp)) / maxHp)}
						min={0}
						max={100}
						onChange={(percent) =>
							onChange({ ...pokemon, currentHp: Math.ceil((percent * maxHp) / 100) })
						}
					/>
					<MonoLabel>%)</MonoLabel>
				</Row>
				<input
					type='range'
					aria-label={`${title} HP bar`}
					className='w-full accent-accent'
					min={0}
					max={maxHp}
					value={Math.min(pokemon.currentHp, maxHp)}
					onChange={(event) => onChange({ ...pokemon, currentHp: Number(event.target.value) })}
				/>
			</div>
			<div className='flex flex-col gap-1.5'>
				{pokemon.moves.map((move, slot) => (
					<MoveRow
						key={slot}
						slot={slot}
						move={move}
						opponentMoves={opponentMoves}
						onSelect={(name) => onChange(withMove(pokemon, slot, name))}
						onChange={(patch) => changeMove(slot, patch)}
					/>
				))}
			</div>
		</Card>
	);
};
