import type { Ref } from 'react';
import { ease } from '../lib/ease';

const RING_LENGTH = 28;

/** The mouse pointer, at the top left of its parent until it is moved; a click sends out a ring. */
export const Pointer = ({
	ref,
	since,
}: {
	ref: Ref<HTMLDivElement>;
	/** Frames since the last click, if there was one. */
	since: number | null;
}) => {
	const ring = since === null ? 1 : ease(since, 0, RING_LENGTH);
	const press = since === null ? 0 : 1 - ease(since, 0, 14);
	return (
		<div ref={ref} className='absolute top-0 left-0 z-50 size-0'>
			<div
				className='absolute -top-8 -left-8 size-16 rounded-full border-2 border-accent-soft'
				style={{ opacity: 1 - ring, transform: `scale(${0.2 + ring})` }}
			/>
			<svg
				width={34}
				height={40}
				viewBox='0 0 17 20'
				className='absolute -top-0.5 -left-0.5 drop-shadow-[0_4px_8px_rgb(0_0_0/0.6)]'
				style={{ transform: `scale(${1 - press * 0.16})`, transformOrigin: '0 0' }}
			>
				<path
					d='M1 1v14.5l3.9-3.6 2.5 6 2.6-1.1-2.5-5.8H13L1 1Z'
					fill='#0d0d10'
					stroke='#fff'
					strokeWidth='1.3'
					strokeLinejoin='round'
				/>
			</svg>
		</div>
	);
};
