export const PLAYER_PLATFORM = {
	Showdown: 'SHOWDOWN',
	Limitless: 'LIMITLESS',
	Rk9: 'RK9',
} as const;

export type PlayerPlatform = (typeof PLAYER_PLATFORM)[keyof typeof PLAYER_PLATFORM];
