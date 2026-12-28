import { AbsoluteFill, useCurrentFrame, useVideoConfig } from 'remotion';
import { Sash } from '../components/Picture';
import { ease } from '../lib/ease';

export const LogoScene = () => {
	const frame = useCurrentFrame();
	const { durationInFrames } = useVideoConfig();
	const shown = ease(frame, 0, 44);
	const name = ease(frame, 8, 44);
	const line = ease(frame, 34, 44);
	const leaving = ease(frame, durationInFrames - 16, 16, 'inOut');
	return (
		<AbsoluteFill
			className='items-center justify-center'
			style={{ opacity: 1 - leaving, transform: `scale(${1 + leaving * 0.04})` }}
		>
			<div className='flex items-center gap-12'>
				<div style={{ opacity: shown, transform: `scale(${1.5 - shown * 0.5})` }}>
					<Sash size={224} />
				</div>
				<div className='pb-4'>
					<span
						className='block font-heading text-[190px] leading-none font-bold tracking-tighter'
						style={{ opacity: name, transform: `translateX(${(1 - name) * 70}px)` }}
					>
						Focus Sash
					</span>
				</div>
			</div>
			<p
				className='mt-10 text-[46px] text-muted'
				style={{ opacity: line, transform: `translateY(${(1 - line) * 30}px)` }}
			>
				Pokémon VGC tournament prep, all in one place.
			</p>
		</AbsoluteFill>
	);
};
