import { PokemonSprite } from '@focus-sash/ui';
import type { IShownMon } from './MonSprites';

/** Sprite and name of a Pokémon; the name alone when its sprite is unknown. */
export const MonLabel = ({ mon, size = 32 }: { mon: IShownMon; size?: number }) => (
	<span className='inline-flex items-center gap-2'>
		{mon.spriteId ? (
			<PokemonSprite spriteId={mon.spriteId} name={mon.name} size={size} />
		) : (
			<span aria-hidden style={{ width: size }} />
		)}
		<span>{mon.name}</span>
	</span>
);
