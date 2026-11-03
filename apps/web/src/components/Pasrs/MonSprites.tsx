import type { PasrsMon } from '@focus-sash/contracts';
import { PokemonSprite } from '@focus-sash/ui';

/** A row of small sprites, e.g. leads or an opponent's six; unknown species show their name. */
export const MonSprites = ({ mons, size = 32 }: { mons: PasrsMon[]; size?: number }) =>
	mons.length ? (
		<span className='inline-flex flex-wrap items-center gap-0.5'>
			{mons.map((mon, index) =>
				mon.spriteId ? (
					<PokemonSprite
						// The same species can appear twice (e.g. both sides' megas); position keeps keys unique.
						key={`${mon.name}-${index}`}
						spriteId={mon.spriteId}
						name={mon.name}
						size={size}
					/>
				) : (
					<span key={`${mon.name}-${index}`} className='px-1 text-xs text-muted'>
						{mon.name}
					</span>
				)
			)}
		</span>
	) : (
		<span className='text-muted'>—</span>
	);
