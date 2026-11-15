/**
 * The colours an archetype or a planned team can be marked with, so it is told apart at a glance;
 * in the order the pickers show them, around the colour wheel. The UI only tints with them:
 * Pokémon sprites stay the only full-colour elements.
 */
export const PALETTE_COLOR = {
	Rose: 'ROSE',
	Orange: 'ORANGE',
	Amber: 'AMBER',
	Lime: 'LIME',
	Green: 'GREEN',
	Teal: 'TEAL',
	Sky: 'SKY',
	Indigo: 'INDIGO',
	Violet: 'VIOLET',
	Fuchsia: 'FUCHSIA',
	Pink: 'PINK',
	Slate: 'SLATE',
} as const;

export type PaletteColor = (typeof PALETTE_COLOR)[keyof typeof PALETTE_COLOR];
