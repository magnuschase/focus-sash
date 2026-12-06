'use client';

import type { ICalcField, ICalcSideField } from '@focus-sash/calc';
import {
	Card,
	CardHeader,
	CardTitle,
	cn,
	MonoLabel,
	ToggleGroup,
	ToggleGroupItem,
} from '@focus-sash/ui';
import {
	ArrowDownToLine,
	Ban,
	BatteryCharging,
	Bean,
	Brain,
	BrickWall,
	CloudFog,
	CloudRain,
	Crosshair,
	Droplets,
	Fish,
	Flame,
	Gem,
	Hammer,
	HandHelping,
	HeartHandshake,
	Lasso,
	Lightbulb,
	Mountain,
	Rainbow,
	Shield,
	Skull,
	Snowflake,
	Sparkles,
	Sprout,
	Sun,
	Tornado,
	TreeDeciduous,
	User,
	Users,
	Wind,
	Zap,
	type LucideIcon,
} from 'lucide-react';
import { CalcToggle } from './CalcToggle';

interface IChoiceOption {
	value: string;
	label: string;
	icon?: LucideIcon;
}

const FORMATS: IChoiceOption[] = [
	{ value: 'Singles', label: 'Singles', icon: User },
	{ value: 'Doubles', label: 'Doubles', icon: Users },
];
const TERRAINS: IChoiceOption[] = [
	{ value: '', label: 'None', icon: Ban },
	{ value: 'Electric', label: 'Electric', icon: Zap },
	{ value: 'Grassy', label: 'Grassy', icon: Sprout },
	{ value: 'Misty', label: 'Misty', icon: CloudFog },
	{ value: 'Psychic', label: 'Psychic', icon: Brain },
];
const WEATHERS: IChoiceOption[] = [
	{ value: '', label: 'None', icon: Ban },
	{ value: 'Sun', label: 'Sun', icon: Sun },
	{ value: 'Rain', label: 'Rain', icon: CloudRain },
	{ value: 'Sand', label: 'Sand', icon: Tornado },
	{ value: 'Snow', label: 'Snow', icon: Snowflake },
];
/** A toggle group can have nothing pressed; this stands for "None", which is a choice here. */
const NONE_VALUE = 'none';
const SIDE_TOGGLES: Array<{
	key: keyof ICalcSideField;
	label: string;
	icon: LucideIcon;
	hint?: string;
}> = [
	{ key: 'protect', label: 'Protect', icon: Shield },
	{ key: 'helpingHand', label: 'Helping Hand', icon: HandHelping },
	{ key: 'auroraVeil', label: 'Aurora Veil', icon: Rainbow },
	{ key: 'reflect', label: 'Reflect', icon: BrickWall },
	{ key: 'lightScreen', label: 'Light Screen', icon: Lightbulb },
	{ key: 'tailwind', label: 'Tailwind', icon: Wind },
	{ key: 'friendGuard', label: 'Friend Guard', icon: HeartHandshake },
	{
		key: 'singleTarget',
		label: 'Single Target',
		icon: Crosshair,
		hint: "The only Pokémon the other's spread moves hit: they do full damage",
	},
	{ key: 'steelySpirit', label: 'Steely Spirit', icon: Hammer },
	{ key: 'charge', label: 'Charge', icon: BatteryCharging },
	{
		key: 'flashFireBoost',
		label: 'Flash Fire Boost',
		icon: Flame,
		hint: 'Its Flash Fire went off: the boost stays after it mega evolves or loses the ability',
	},
	{
		key: 'commander',
		label: 'Commander',
		icon: Fish,
		hint: 'It has a Tatsugiri in its mouth: +2 to every stat',
	},
	{ key: 'stealthRock', label: 'Stealth Rock', icon: Mountain },
	{ key: 'leechSeed', label: 'Leech Seed', icon: Bean },
	{ key: 'saltCure', label: 'Salt Cure', icon: Gem },
	{ key: 'curse', label: 'Curse', icon: Skull },
	{ key: 'binding', label: 'Binding', icon: Lasso },
	{ key: 'ingrain', label: 'Ingrain', icon: TreeDeciduous },
	{ key: 'aquaRing', label: 'Aqua Ring', icon: Droplets },
];
const SPIKES = ['0', '1', '2', '3'];
const SIDE_NAMES = ['Pokémon 1', 'Pokémon 2'];

/**
 * One of a few, side by side. Stacked puts each icon above its label, so a row of five keeps its
 * width.
 */
const Choice = ({
	label,
	options,
	value,
	stacked = false,
	onChange,
}: {
	label: string;
	options: IChoiceOption[];
	value: string;
	stacked?: boolean;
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
		{options.map(({ value: optionValue, label: optionLabel, icon: Icon }) => (
			<ToggleGroupItem
				key={optionLabel}
				value={optionValue || NONE_VALUE}
				className={cn(stacked && 'h-auto flex-col gap-0.5 py-1.5')}
			>
				{Icon && <Icon aria-hidden />}
				{optionLabel}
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
				options={FORMATS}
				value={field.format}
				onChange={(format) => onChange({ ...field, format: format as ICalcField['format'] })}
			/>
			<Choice
				label='Terrain'
				options={TERRAINS}
				value={field.terrain}
				stacked
				onChange={(terrain) => onChange({ ...field, terrain })}
			/>
			<Choice
				label='Weather'
				options={WEATHERS}
				value={field.weather}
				stacked
				onChange={(weather) => onChange({ ...field, weather })}
			/>
			<div className='flex justify-center gap-1'>
				<CalcToggle
					label='Fairy Aura'
					pressed={field.fairyAura}
					onChange={(fairyAura) =>
						onChange({ ...field, fairyAura, manual: { ...field.manual, fairyAura } })
					}
				>
					<Sparkles aria-hidden />
					Fairy Aura
				</CalcToggle>
				<CalcToggle
					label='Gravity'
					pressed={field.gravity}
					onChange={(gravity) => onChange({ ...field, gravity })}
				>
					<ArrowDownToLine aria-hidden />
					Gravity
				</CalcToggle>
			</div>
			<div className='grid grid-cols-2 gap-x-3 gap-y-1'>
				{SIDE_NAMES.map((name) => (
					<MonoLabel key={name} className='text-center'>
						{name}
					</MonoLabel>
				))}
				{SIDE_TOGGLES.flatMap(({ key, label, icon: Icon, hint }) =>
					field.sides.map((side, index) => (
						<CalcToggle
							key={`${key}${SIDE_NAMES[index]}`}
							label={`${label} (${SIDE_NAMES[index]})`}
							hint={hint ?? label}
							pressed={Boolean(side[key])}
							className='w-full min-w-0 justify-start gap-1.5 [&_svg]:size-3.5'
							onChange={(pressed) => changeSide(index, { [key]: pressed })}
						>
							<Icon aria-hidden />
							<span className='truncate'>{label}</span>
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
