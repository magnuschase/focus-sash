import type { PaletteColor } from '@focus-sash/contracts';
import { cn } from '@focus-sash/ui';
import { PALETTE_TINTS } from '@/lib/palette/paletteTints';

/** A small dot in an archetype's or a planned team's colour; nothing without one. */
export const ColorDot = ({
	color,
	className,
}: {
	color: PaletteColor | null;
	className?: string;
}) =>
	color ? (
		<span
			aria-hidden
			className={cn(
				'inline-block size-2.5 shrink-0 rounded-full border',
				PALETTE_TINTS[color].dot,
				className
			)}
		/>
	) : null;
