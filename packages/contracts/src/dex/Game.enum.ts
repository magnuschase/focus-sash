export const GAME = {
	Champions: 'CHAMPIONS',
	ScarletViolet: 'SCARLET_VIOLET',
} as const;

export type Game = (typeof GAME)[keyof typeof GAME];
