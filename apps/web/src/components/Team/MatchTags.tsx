import type { MatchTag } from '@focus-sash/contracts';
import { ARCHETYPE_TAG_SOURCE } from '@focus-sash/contracts';
import { cn } from '@focus-sash/ui';
import { PALETTE_TINTS } from '@/lib/palette/paletteTints';

/** A match's archetype tags, tinted with their colours; an automatic one says so on hover. */
export const MatchTags = ({ tags }: { tags: MatchTag[] }) =>
	tags.length ? (
		<ul className='flex flex-wrap gap-1.5' aria-label='Archetypes'>
			{tags.map((tag) => (
				<li
					key={tag.archetypeId}
					className={cn(
						'rounded px-1.5 py-0.5 font-mono text-[0.65rem] tracking-wider uppercase',
						tag.color ? PALETTE_TINTS[tag.color].tag : 'bg-surface-raised text-muted'
					)}
					title={
						tag.assignedBy === ARCHETYPE_TAG_SOURCE.Auto
							? `Tagged automatically: its opponent team weighs ${tag.score ?? '?'}`
							: 'Tagged by you'
					}
				>
					{tag.name}
				</li>
			))}
		</ul>
	) : null;
