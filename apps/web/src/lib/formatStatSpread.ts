import type { StatSpreadValues } from '@focus-sash/contracts';

const STAT_LABELS = [
	['hp', 'HP'],
	['atk', 'Atk'],
	['def', 'Def'],
	['spa', 'SpA'],
	['spd', 'SpD'],
	['spe', 'Spe'],
] as const;

/** { hp: 252, spe: 4 } → "252 HP / 4 Spe" (Showdown export order). */
export const formatStatSpread = (spread: StatSpreadValues | null) =>
	spread
		? STAT_LABELS.filter(([key]) => spread[key] !== undefined)
				.map(([key, label]) => `${spread[key]} ${label}`)
				.join(' / ')
		: '';
