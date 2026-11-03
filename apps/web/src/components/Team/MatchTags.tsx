import type { MatchTag } from '@focus-sash/contracts';
import { ARCHETYPE_TAG_SOURCE } from '@focus-sash/contracts';

/** A match's archetype tags; an automatic one says so on hover. */
export const MatchTags = ({ tags }: { tags: MatchTag[] }) =>
	tags.length ? (
		<ul className='flex flex-wrap gap-1.5' aria-label='Archetypes'>
			{tags.map((tag) => (
				<li
					key={tag.archetypeId}
					className='rounded bg-surface-raised px-1.5 py-0.5 font-mono text-[0.65rem] tracking-wider text-muted uppercase'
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
