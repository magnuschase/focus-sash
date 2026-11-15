import { PALETTE_COLOR, type PaletteColor } from '@focus-sash/contracts';

/**
 * How each palette colour marks things, as tints only: a tag's fill and ring, a small dot, a card's
 * edge. The classes are spelled out so Tailwind generates them.
 */
export const PALETTE_TINTS: Record<
	PaletteColor,
	{ label: string; tag: string; dot: string; edge: string }
> = {
	[PALETTE_COLOR.Rose]: {
		label: 'Rose',
		tag: 'bg-palette-rose/15 text-foreground ring-1 ring-palette-rose/40 ring-inset',
		dot: 'border-palette-rose bg-palette-rose/50',
		edge: 'border-l-palette-rose/60',
	},
	[PALETTE_COLOR.Orange]: {
		label: 'Orange',
		tag: 'bg-palette-orange/15 text-foreground ring-1 ring-palette-orange/40 ring-inset',
		dot: 'border-palette-orange bg-palette-orange/50',
		edge: 'border-l-palette-orange/60',
	},
	[PALETTE_COLOR.Amber]: {
		label: 'Yellow',
		tag: 'bg-palette-amber/15 text-foreground ring-1 ring-palette-amber/40 ring-inset',
		dot: 'border-palette-amber bg-palette-amber/50',
		edge: 'border-l-palette-amber/60',
	},
	[PALETTE_COLOR.Lime]: {
		label: 'Lime',
		tag: 'bg-palette-lime/15 text-foreground ring-1 ring-palette-lime/40 ring-inset',
		dot: 'border-palette-lime bg-palette-lime/50',
		edge: 'border-l-palette-lime/60',
	},
	[PALETTE_COLOR.Green]: {
		label: 'Green',
		tag: 'bg-palette-green/15 text-foreground ring-1 ring-palette-green/40 ring-inset',
		dot: 'border-palette-green bg-palette-green/50',
		edge: 'border-l-palette-green/60',
	},
	[PALETTE_COLOR.Teal]: {
		label: 'Teal',
		tag: 'bg-palette-teal/15 text-foreground ring-1 ring-palette-teal/40 ring-inset',
		dot: 'border-palette-teal bg-palette-teal/50',
		edge: 'border-l-palette-teal/60',
	},
	[PALETTE_COLOR.Sky]: {
		label: 'Sky',
		tag: 'bg-palette-sky/15 text-foreground ring-1 ring-palette-sky/40 ring-inset',
		dot: 'border-palette-sky bg-palette-sky/50',
		edge: 'border-l-palette-sky/60',
	},
	[PALETTE_COLOR.Indigo]: {
		label: 'Indigo',
		tag: 'bg-palette-indigo/15 text-foreground ring-1 ring-palette-indigo/40 ring-inset',
		dot: 'border-palette-indigo bg-palette-indigo/50',
		edge: 'border-l-palette-indigo/60',
	},
	[PALETTE_COLOR.Violet]: {
		label: 'Violet',
		tag: 'bg-palette-violet/15 text-foreground ring-1 ring-palette-violet/40 ring-inset',
		dot: 'border-palette-violet bg-palette-violet/50',
		edge: 'border-l-palette-violet/60',
	},
	[PALETTE_COLOR.Fuchsia]: {
		label: 'Fuchsia',
		tag: 'bg-palette-fuchsia/15 text-foreground ring-1 ring-palette-fuchsia/40 ring-inset',
		dot: 'border-palette-fuchsia bg-palette-fuchsia/50',
		edge: 'border-l-palette-fuchsia/60',
	},
	[PALETTE_COLOR.Pink]: {
		label: 'Pink',
		tag: 'bg-palette-pink/15 text-foreground ring-1 ring-palette-pink/40 ring-inset',
		dot: 'border-palette-pink bg-palette-pink/50',
		edge: 'border-l-palette-pink/60',
	},
	[PALETTE_COLOR.Slate]: {
		label: 'Slate',
		tag: 'bg-palette-slate/15 text-foreground ring-1 ring-palette-slate/40 ring-inset',
		dot: 'border-palette-slate bg-palette-slate/50',
		edge: 'border-l-palette-slate/60',
	},
};
