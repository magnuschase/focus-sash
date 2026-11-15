'use client';

import GradientWaves from '../../react-bits/GradientWaves/GradientWaves';
import { cn } from '../../lib/cn';

/**
 * React Bits GradientWaves with the "Dusk" preset (amplitude 2.5, swell 35); login and landing pages.
 * The light follows the cursor and a click swells the waves unless `cursorEffect` is off. It is as
 * tall as the largest viewport, so a phone's browser bars showing and hiding on scroll do not
 * resize it.
 */
export const WavesBackground = ({
	cursorEffect = true,
	className,
}: {
	cursorEffect?: boolean;
	className?: string;
}) => (
	<div
		aria-hidden
		className={cn('pointer-events-none fixed inset-x-0 top-0 -z-10 h-lvh', className)}
	>
		<GradientWaves
			waveColor='#FF9FFC'
			amplitude={2.5}
			swell={35}
			lightAngle={120}
			speed={0.4}
			mouseInteraction={cursorEffect}
			swellOnClick={cursorEffect}
			backgroundColor='#0d0d10'
		/>
	</div>
);
