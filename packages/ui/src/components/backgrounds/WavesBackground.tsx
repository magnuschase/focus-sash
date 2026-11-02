'use client';

import GradientWaves from '../../react-bits/GradientWaves/GradientWaves';
import { cn } from '../../lib/cn';

/** React Bits GradientWaves with the "Dusk" preset (amplitude 2.5, swell 35); login and landing pages. */
export const WavesBackground = ({ className }: { className?: string }) => (
	<div aria-hidden className={cn('pointer-events-none fixed inset-0 -z-10', className)}>
		<GradientWaves
			waveColor='#FF9FFC'
			amplitude={2.5}
			swell={35}
			lightAngle={120}
			speed={0.4}
			backgroundColor='#0d0d10'
		/>
	</div>
);
