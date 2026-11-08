import type { Meta, StoryObj } from '@storybook/react-vite';

const TOKENS = [
	['background', 'bg-background'],
	['surface', 'bg-surface'],
	['surface-raised', 'bg-surface-raised'],
	['border', 'bg-border'],
	['border-strong', 'bg-border-strong'],
	['foreground', 'bg-foreground'],
	['muted', 'bg-muted'],
	['subtle', 'bg-subtle'],
	['accent', 'bg-accent'],
	['accent-strong', 'bg-accent-strong'],
	['accent-soft', 'bg-accent-soft'],
	['accent-muted', 'bg-accent-muted'],
	['link', 'bg-link'],
	['success', 'bg-success'],
	['danger', 'bg-danger'],
	['category-physical', 'bg-category-physical'],
	['category-special', 'bg-category-special'],
	['category-status', 'bg-category-status'],
];

/** Archetypes and planned teams are marked with these, always as tints. */
const PALETTE = [
	['rose', 'bg-palette-rose/15 ring-palette-rose/40', 'border-palette-rose bg-palette-rose/50'],
	[
		'orange',
		'bg-palette-orange/15 ring-palette-orange/40',
		'border-palette-orange bg-palette-orange/50',
	],
	[
		'amber',
		'bg-palette-amber/15 ring-palette-amber/40',
		'border-palette-amber bg-palette-amber/50',
	],
	['lime', 'bg-palette-lime/15 ring-palette-lime/40', 'border-palette-lime bg-palette-lime/50'],
	['teal', 'bg-palette-teal/15 ring-palette-teal/40', 'border-palette-teal bg-palette-teal/50'],
	['sky', 'bg-palette-sky/15 ring-palette-sky/40', 'border-palette-sky bg-palette-sky/50'],
	[
		'violet',
		'bg-palette-violet/15 ring-palette-violet/40',
		'border-palette-violet bg-palette-violet/50',
	],
	['pink', 'bg-palette-pink/15 ring-palette-pink/40', 'border-palette-pink bg-palette-pink/50'],
];

/** The design tokens of `globals.css`, and the palette's tints. */
const Colours = () => (
	<div className='flex flex-col gap-8'>
		<section className='flex flex-col gap-3'>
			<h2 className='font-heading text-lg'>Tokens</h2>
			<ul className='grid grid-cols-[repeat(auto-fill,minmax(10rem,1fr))] gap-3'>
				{TOKENS.map(([name, swatch]) => (
					<li key={name} className='flex items-center gap-3 text-sm'>
						<span aria-hidden className={`size-8 rounded-lg border border-border ${swatch}`} />
						<code>{name}</code>
					</li>
				))}
			</ul>
		</section>
		<section className='flex flex-col gap-3'>
			<h2 className='font-heading text-lg'>Palette</h2>
			<p className='max-w-prose text-sm text-muted'>
				Pokémon sprites are the only full-colour elements. Archetypes and planned teams take a
				palette colour that only tints: a tag&apos;s fill and ring, a dot, a card&apos;s edge.
			</p>
			<ul className='flex flex-wrap gap-3'>
				{PALETTE.map(([name, tag, dot]) => (
					<li key={name} className='flex items-center gap-2'>
						<span aria-hidden className={`size-2.5 rounded-full border ${dot}`} />
						<span
							className={`rounded px-1.5 py-0.5 font-mono text-[0.65rem] tracking-wider text-foreground uppercase ring-1 ring-inset ${tag}`}
						>
							{name}
						</span>
					</li>
				))}
			</ul>
		</section>
	</div>
);

const meta = {
	title: 'Foundations/Colours',
	component: Colours,
	tags: ['!autodocs'],
} satisfies Meta<typeof Colours>;

export default meta;
type Story = StoryObj<typeof meta>;

export const TokensAndPalette: Story = {};
