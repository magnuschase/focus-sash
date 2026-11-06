/**
 * The colours an archetype or a planned team can be marked with, so it is told apart at a glance.
 * The UI only tints with them: Pokémon sprites stay the only full-colour elements.
 */
export const PALETTE_COLOR = {
	Rose: 'ROSE',
	Orange: 'ORANGE',
	Amber: 'AMBER',
	Lime: 'LIME',
	Teal: 'TEAL',
	Sky: 'SKY',
	Violet: 'VIOLET',
	Pink: 'PINK',
} as const;

export type PaletteColor = (typeof PALETTE_COLOR)[keyof typeof PALETTE_COLOR];
