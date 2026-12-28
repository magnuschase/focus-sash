import { AbsoluteFill, useCurrentFrame } from 'remotion';

/** The app's square grid, drifting, with a violet glow that the scenes share. */
export const Backdrop = () => {
	const frame = useCurrentFrame();
	const drift = (frame * 0.18) % 44;
	return (
		<AbsoluteFill className='bg-background'>
			<div
				className='square-grid absolute -inset-12'
				style={{ transform: `translate(${-drift}px, ${-drift}px)` }}
			/>
			<AbsoluteFill
				style={{
					background:
						'radial-gradient(60% 55% at 50% 108%, rgb(139 92 246 / 0.2), transparent 70%), radial-gradient(80% 80% at 50% 40%, transparent 40%, #0d0d10 100%)',
				}}
			/>
		</AbsoluteFill>
	);
};
