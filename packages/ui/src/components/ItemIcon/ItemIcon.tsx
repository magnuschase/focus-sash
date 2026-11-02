import { cn } from '../../lib/cn';
import { itemIconStyle } from './itemIconStyle';

export interface IItemIconProps {
	/** Index into Showdown's item icon sheet (`itemSpriteNum` in the API). */
	spriteNum: number;
	name: string;
	/** Rendered size in pixels; multiples of 24 keep the pixel art crisp. */
	size?: number;
	className?: string;
}

/** Held item icon, cut from Showdown's 24×24 item sprite sheet. */
export const ItemIcon = ({ spriteNum, name, size = 24, className }: IItemIconProps) => (
	<span
		role='img'
		aria-label={name}
		title={name}
		style={itemIconStyle(spriteNum, size)}
		className={cn('inline-block shrink-0 bg-no-repeat [image-rendering:pixelated]', className)}
	/>
);
