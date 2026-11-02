import type { PokemonType } from './PokemonType.type';
import { TYPE_ICONS } from './typeIcons';

export interface ITypeIconProps {
	type: PokemonType;
	size?: number;
	className?: string;
}

/** Round type icon (white glyph on the type colour), decorative: pair it with the type name. */
export const TypeIcon = ({ type, size = 16, className }: ITypeIconProps) => {
	const { color, shapes } = TYPE_ICONS[type];
	return (
		<svg
			viewBox='0 0 256 256'
			width={size}
			height={size}
			aria-hidden
			focusable='false'
			className={className}
		>
			<circle cx={128} cy={128} r={128} fill={color} />
			{shapes.map(({ d, cutout }) => (
				<path key={d} d={d} fill={cutout ? color : '#fff'} />
			))}
		</svg>
	);
};
