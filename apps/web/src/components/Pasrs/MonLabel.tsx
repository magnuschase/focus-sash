import type { PasrsMon } from '@focus-sash/contracts';
import { PokemonSprite } from '@focus-sash/ui';

/** Sprite and name of a Pokémon in the report; the name alone when its sprite is unknown. */
export const MonLabel = ({ mon, size = 32 }: { mon: PasrsMon; size?: number }) => (
	<span className='inline-flex items-center gap-2'>
		{mon.spriteId ? (
			<PokemonSprite spriteId={mon.spriteId} name={mon.name} size={size} />
		) : (
			<span aria-hidden style={{ width: size }} />
		)}
		<span>{mon.name}</span>
	</span>
);
