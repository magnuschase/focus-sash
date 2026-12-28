import type { ReactNode } from 'react';
import { AbsoluteFill } from 'remotion';
import { Caption } from './Caption';
import { Rise } from './Rise';

/** The width and height of the window under a feature's sentence; it runs off the bottom edge. */
export const STAGE = { width: 1720, height: 860 };

/** One feature: what it is for, and the app doing it. */
export const Feature = ({
	title,
	detail,
	until,
	next,
	children,
}: {
	title: string;
	detail: string;
	/** When `next` takes the sentence's place. */
	until?: number;
	next?: { title: string; detail: string };
	children: ReactNode;
}) => (
	<AbsoluteFill>
		<Caption className='top-[58px] left-[100px]' title={title} detail={detail} until={until} />
		{next && until !== undefined && (
			<Caption
				className='top-[58px] left-[100px]'
				title={next.title}
				detail={next.detail}
				at={until}
			/>
		)}
		<Rise className='top-[248px] left-[100px]' at={8}>
			{children}
		</Rise>
	</AbsoluteFill>
);
