'use client';

import type { ICalcField, ICalcSideField } from '@focus-sash/calc';
import {
	Card,
	CardHeader,
	CardTitle,
	MonoLabel,
	ToggleGroup,
	ToggleGroupItem,
} from '@focus-sash/ui';
import { CalcToggle } from './CalcToggle';

const TERRAINS = [
	{ value: '', label: 'None' },
	{ value: 'Electric', label: 'Electric' },
	{ value: 'Grassy', label: 'Grassy' },
	{ value: 'Misty', label: 'Misty' },
	{ value: 'Psychic', label: 'Psychic' },
];
const WEATHERS = [
	{ value: '', label: 'None' },
	{ value: 'Sun', label: 'Sun' },
	{ value: 'Rain', label: 'Rain' },
	{ value: 'Sand', label: 'Sand' },
	{ value: 'Snow', label: 'Snow' },
];
/** A toggle group can have nothing pressed; this stands for "None", which is a choice here. */
const NONE_VALUE = 'none';
const SIDE_TOGGLES: Array<{ key: keyof ICalcSideField; label: string; hint?: string }> = [
	{ key: 'protect', label: 'Protect' },
	{ key: 'helpingHand', label: 'Helping Hand' },
	{ key: 'auroraVeil', label: 'Aurora Veil' },
	{ key: 'reflect', label: 'Reflect' },
	{ key: 'lightScreen', label: 'Light Screen' },
	{ key: 'tailwind', label: 'Tailwind' },
	{ key: 'friendGuard', label: 'Friend Guard' },
	{
		key: 'singleTarget',
		label: 'Single Target',
		hint: "The only Pokémon the other's spread moves hit: they do full damage",
	},
	{ key: 'steelySpirit', label: 'Steely Spirit' },
	{ key: 'charge', label: 'Charge' },
	{
		key: 'flashFireBoost',
		label: 'Flash Fire Boost',
		hint: 'Its Flash Fire went off: the boost stays after it mega evolves or loses the ability',
	},
	{
		key: 'commander',
		label: 'Commander',
		hint: 'It has a Tatsugiri in its mouth: +2 to every stat',
	},
	{ key: 'stealthRock', label: 'Stealth Rock' },
	{ key: 'leechSeed', label: 'Leech Seed' },
	{ key: 'saltCure', label: 'Salt Cure' },
	{ key: 'curse', label: 'Curse' },
	{ key: 'binding', label: 'Binding' },
	{ key: 'ingrain', label: 'Ingrain' },
	{ key: 'aquaRing', label: 'Aqua Ring' },
];
const SPIKES = ['0', '1', '2', '3'];
const SIDE_NAMES = ['Pokémon 1', 'Pokémon 2'];

const Choice = ({
	label,
	options,
	value,
	onChange,
}: {
	label: string;
	options: Array<{ value: string; label: string }>;
	value: string;
	onChange: (value: string) => void;
}) => (
	<ToggleGroup
		type='single'
		size='sm'
		variant='outline'
		aria-label={label}
		className='w-full justify-center'
		value={value || NONE_VALUE}
		onValueChange={(next) => {
			if (next) {
				onChange(next === NONE_VALUE ? '' : next);
			}
		}}
	>
		{options.map((option) => (
			<ToggleGroupItem key={option.label} value={option.value || NONE_VALUE}>
				{option.label}
			</ToggleGroupItem>
		))}
	</ToggleGroup>
);

/** The field in the middle: what applies to both sides, then one column per side. */
export const FieldPanel = ({
	field,
	onChange,
}: {
	field: ICalcField;
	onChange: (field: ICalcField) => void;
}) => {
	const changeSide = (index: number, patch: Partial<ICalcSideField>) =>
		onChange({
			...field,
			sides: field.sides.map((side, sideIndex) =>
				sideIndex === index ? { ...side, ...patch } : side
			) as ICalcField['sides'],
		});

	return (
		<Card className='flex min-w-0 flex-col gap-3 p-4 sm:p-4'>
			<CardHeader className='mb-0'>
				<CardTitle className='text-lg'>Field</CardTitle>
			</CardHeader>
			<Choice
				label='Format'
				options={[
					{ value: 'Singles', label: 'Singles' },
					{ value: 'Doubles', label: 'Doubles' },
				]}
				value={field.format}
				onChange={(format) => onChange({ ...field, format: format as ICalcField['format'] })}
			/>
			<Choice
				label='Terrain'
				options={TERRAINS}
				value={field.terrain}
				onChange={(terrain) => onChange({ ...field, terrain })}
			/>
			<Choice
				label='Weather'
				options={WEATHERS}
				value={field.weather}
				onChange={(weather) => onChange({ ...field, weather })}
			/>
			<div className='flex justify-center gap-1'>
				<CalcToggle
					label='Fairy Aura'
					pressed={field.fairyAura}
					onChange={(fairyAura) =>
						onChange({ ...field, fairyAura, manual: { ...field.manual, fairyAura } })
					}
				/>
				<CalcToggle
					label='Gravity'
					pressed={field.gravity}
					onChange={(gravity) => onChange({ ...field, gravity })}
				/>
			</div>
			<div className='grid grid-cols-2 gap-x-3 gap-y-1'>
				{SIDE_NAMES.map((name) => (
					<MonoLabel key={name} className='text-center'>
						{name}
					</MonoLabel>
				))}
				{SIDE_TOGGLES.flatMap(({ key, label, hint }) =>
					field.sides.map((side, index) => (
						<CalcToggle
							key={`${key}${SIDE_NAMES[index]}`}
							label={`${label} (${SIDE_NAMES[index]})`}
							hint={hint}
							pressed={Boolean(side[key])}
							className='w-full'
							onChange={(pressed) => changeSide(index, { [key]: pressed })}
						>
							{label}
						</CalcToggle>
					))
				)}
				{field.sides.map((side, index) => (
					<Choice
						key={SIDE_NAMES[index]}
						label={`Spikes (${SIDE_NAMES[index]})`}
						options={SPIKES.map((value) => ({
							value,
							label: value === '3' ? '3 Spikes' : value,
						}))}
						value={String(side.spikes)}
						onChange={(spikes) => changeSide(index, { spikes: Number(spikes) })}
					/>
				))}
			</div>
		</Card>
	);
};
