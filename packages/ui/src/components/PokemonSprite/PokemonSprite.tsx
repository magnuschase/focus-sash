import { cn } from '../../lib/cn';
import { spriteUrl, type SpriteStyle } from './spriteUrl';

export interface IPokemonSpriteProps {
	spriteId: string;
	name: string;
	size?: number;
	spriteStyle?: SpriteStyle;
	className?: string;
}

/** Pokémon sprites are the only full-colour elements in the otherwise monochrome UI. */
export const PokemonSprite = ({
	spriteId,
	name,
	size = 48,
	spriteStyle = 'pixel',
	className,
}: IPokemonSpriteProps) => (
	<img
		src={spriteUrl(spriteId, spriteStyle)}
		alt={name}
		title={name}
		width={size}
		height={size}
		loading='lazy'
		className={cn(
			spriteStyle === 'pixel' && '[image-rendering:pixelated]',
			'object-contain',
			className
		)}
	/>
);
