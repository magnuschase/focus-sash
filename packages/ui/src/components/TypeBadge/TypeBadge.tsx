import type { CSSProperties } from 'react';
import { cn } from '../../lib/cn';
import { isPokemonType } from './isPokemonType';
import { TypeIcon } from './TypeIcon';
import { TYPE_ICONS } from './typeIcons';

export interface ITypeBadgeProps {
	/** Type name as Showdown spells it ("Steel"); unknown names render as a plain badge. */
	type: string;
	className?: string;
}

/** Pill with the type icon and name, tinted with the type colour. */
export const TypeBadge = ({ type, className }: ITypeBadgeProps) => {
	const known = isPokemonType(type);
	// 8-digit hex: ~15% tint for the fill, ~40% for the border.
	const tint: CSSProperties | undefined = known
		? {
				backgroundColor: `${TYPE_ICONS[type].color}26`,
				borderColor: `${TYPE_ICONS[type].color}66`,
			}
		: undefined;

	return (
		<span
			style={tint}
			className={cn(
				'inline-flex items-center gap-1.5 rounded-full border border-border bg-surface-raised py-0.5 pr-2.5 pl-1 font-mono text-xs leading-5 text-foreground',
				!known && 'pl-2.5',
				className
			)}
		>
			{known && <TypeIcon type={type} size={16} />}
			{type}
		</span>
	);
};
