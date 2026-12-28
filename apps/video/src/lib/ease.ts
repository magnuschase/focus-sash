import { Easing, interpolate } from 'remotion';

const OUT = Easing.bezier(0.16, 1, 0.3, 1);
const IN_OUT = Easing.bezier(0.65, 0, 0.35, 1);

/** From 0 to 1 over `length` frames from `start`. */
export const ease = (frame: number, start: number, length: number, kind: 'out' | 'inOut' = 'out') =>
	interpolate(frame, [start, start + length], [0, 1], {
		easing: kind === 'out' ? OUT : IN_OUT,
		extrapolateLeft: 'clamp',
		extrapolateRight: 'clamp',
	});
