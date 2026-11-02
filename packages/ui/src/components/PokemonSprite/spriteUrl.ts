const SHOWDOWN_SPRITES = 'https://play.pokemonshowdown.com/sprites';

export type SpriteStyle = 'pixel' | 'home';

/**
 * Showdown sprite for a sprite id (`fluttermane`, `urshifu-rapidstrike`, `charizard-megax`).
 * `pixel` uses the gen5-style set, which covers every species and form.
 */
export const spriteUrl = (spriteId: string, style: SpriteStyle = 'pixel') =>
	style === 'pixel'
		? `${SHOWDOWN_SPRITES}/gen5/${spriteId}.png`
		: `${SHOWDOWN_SPRITES}/home-centered/${spriteId}.png`;
