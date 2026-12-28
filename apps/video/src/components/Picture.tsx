import { spriteUrl } from '@focus-sash/ui';
import { Img, staticFile } from 'remotion';

const SASH = staticFile('generated/focus-sash.png');

/** The app's logo: the item it is named after. */
export const Sash = ({ size }: { size: number }) => (
	<Img src={SASH} width={size} height={size} className='[image-rendering:pixelated]' />
);

/** A Pokémon as the app draws it, large. */
export const BigSprite = ({ spriteId, size }: { spriteId: string; size: number }) => (
	<Img
		src={spriteUrl(spriteId, 'pixel')}
		width={size}
		height={size}
		className='object-contain [image-rendering:pixelated]'
	/>
);
