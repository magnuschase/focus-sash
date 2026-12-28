import { useCurrentFrame, useVideoConfig } from 'remotion';
import type { ReactNode } from 'react';
import { cn } from '@focus-sash/ui';
import { ease } from '../lib/ease';

/** Brings its content up into place, and lets it go at the end of the scene. */
export const Rise = ({
	children,
	at = 0,
	from = 160,
	className,
}: {
	children: ReactNode;
	at?: number;
	/** How far below its place it starts. */
	from?: number;
	className?: string;
}) => {
	const frame = useCurrentFrame();
	const { durationInFrames } = useVideoConfig();
	const shown = ease(frame, at, 48);
	const leaving = ease(frame, durationInFrames - 16, 16, 'inOut');
	return (
		<div
			className={cn('absolute', className)}
			style={{
				opacity: Math.min(1, shown * 1.6) * (1 - leaving),
				transform: `translateY(${(1 - shown) * from - leaving * 40}px) scale(${0.96 + shown * 0.04 - leaving * 0.015})`,
			}}
		>
			{children}
		</div>
	);
};
