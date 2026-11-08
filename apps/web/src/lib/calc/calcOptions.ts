import { ABILITIES, ITEMS, MOVES, NATURES, NO_MOVE, TYPES } from '@focus-sash/calc';

const NONE = '(none)';
const STAT_LABELS: Record<string, string> = {
	at: 'Atk',
	df: 'Def',
	sa: 'SpA',
	sd: 'SpD',
	sp: 'Spe',
};

const toOption = (value: string) => ({ value, label: value });

const natureLabel = (name: string) => {
	const [raised, lowered] = NATURES[name] ?? [];
	return raised && lowered && STAT_LABELS[raised] && STAT_LABELS[lowered]
		? `${name} (+${STAT_LABELS[raised]}, -${STAT_LABELS[lowered]})`
		: name;
};

const sorted = (values: string[]) => [...values].sort((a, b) => a.localeCompare(b));

/** The lists the calculator's fields offer; `none` stands for an empty ability, item or type. */
export const CALC_OPTIONS = {
	none: NONE,
	moves: [
		toOption(NO_MOVE),
		...sorted(Object.keys(MOVES).filter((name) => name !== NO_MOVE)).map(toOption),
	],
	items: [toOption(NONE), ...sorted(ITEMS).map(toOption)],
	abilities: [toOption(NONE), ...sorted(ABILITIES).map(toOption)],
	natures: sorted(Object.keys(NATURES)).map((value) => ({ value, label: natureLabel(value) })),
	types: TYPES.map(toOption),
	secondTypes: [toOption(NONE), ...TYPES.map(toOption)],
	categories: ['Physical', 'Special', 'Status'].map(toOption),
	statuses: [
		'Healthy',
		'Poisoned',
		'Badly Poisoned',
		'Burned',
		'Paralyzed',
		'Asleep',
		'Frozen',
	].map(toOption),
	toxicCounters: Array.from({ length: 15 }, (_, index) => ({
		value: String(index + 1),
		label: `${index + 1}/16`,
	})),
	boosts: Array.from({ length: 13 }, (_, index) => {
		const boost = 6 - index;
		return { value: String(boost), label: boost > 0 ? `+${boost}` : String(boost) };
	}),
	supremeOverlord: Array.from({ length: 6 }, (_, index) => ({
		value: String(index),
		label: `${index} down`,
	})),
	rivalry: [
		{ value: 'Off', label: 'Off' },
		{ value: 'Same', label: 'Same gender' },
		{ value: 'Opposite', label: 'Opposite genders' },
	],
	effectTimes: Array.from({ length: 7 }, (_, index) => ({
		value: String(index),
		label: `${index}x effect`,
	})),
};
