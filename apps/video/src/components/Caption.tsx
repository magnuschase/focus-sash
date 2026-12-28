import { useCurrentFrame, useVideoConfig } from 'remotion';
import { cn } from '@focus-sash/ui';
import { ease } from '../lib/ease';

/** A scene's sentence, coming in word by word, and a quieter line under it. */
export const Caption = ({
	title,
	detail,
	at = 0,
	until,
	className,
	size = 76,
}: {
	title: string;
	detail?: string;
	at?: number;
	/** The frame it is gone at; the end of the scene when left out. */
	until?: number;
	className?: string;
	size?: number;
}) => {
	const frame = useCurrentFrame();
	const { durationInFrames } = useVideoConfig();
	const words = title.split(' ');
	const leaving = ease(frame, (until ?? durationInFrames) - 16, 16, 'inOut');
	if (frame < at || leaving === 1) {
		return null;
	}
	return (
		<div
			className={cn('absolute flex flex-col gap-3', className)}
			style={{ opacity: 1 - leaving, transform: `translateY(${-leaving * 24}px)` }}
		>
			<h1
				className='font-heading leading-[1.08] font-bold tracking-tight text-foreground'
				style={{ fontSize: size }}
			>
				{words.map((word, index) => {
					const shown = ease(frame, at + index * 4, 36);
					return (
						<span key={`${word}-${index}`} className='inline-block overflow-hidden pb-2 align-top'>
							<span
								className='inline-block'
								style={{ opacity: shown, transform: `translateY(${(1 - shown) * 70}%)` }}
							>
								{word}
								{index < words.length - 1 && '\u00a0'}
							</span>
						</span>
					);
				})}
			</h1>
			{detail && (
				<p
					className='font-sans text-[30px] leading-snug text-muted'
					style={{ opacity: ease(frame, at + 16, 40) }}
				>
					{detail}
				</p>
			)}
		</div>
	);
};
