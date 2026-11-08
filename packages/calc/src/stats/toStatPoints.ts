const STATS = ['hp', 'atk', 'def', 'spa', 'spd', 'spe'] as const;
const MAX_STAT_POINTS = 32;

type Spread = Partial<Record<(typeof STATS)[number], number>>;

/**
 * A spread as Stat Points, every stat filled in. A spread over 32 in any stat is written in EVs,
 * as a paste of another format is: 252 EVs are 32 Stat Points.
 */
export const toStatPoints = (spread: Spread | null | undefined): Required<Spread> => {
	const isInEvs = STATS.some((stat) => (spread?.[stat] ?? 0) > MAX_STAT_POINTS);
	const convert = (value: number) => (isInEvs ? Math.floor((value + 4) / 8) : value);
	return {
		hp: convert(spread?.hp ?? 0),
		atk: convert(spread?.atk ?? 0),
		def: convert(spread?.def ?? 0),
		spa: convert(spread?.spa ?? 0),
		spd: convert(spread?.spd ?? 0),
		spe: convert(spread?.spe ?? 0),
	};
};
