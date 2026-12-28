import { AbsoluteFill, Img, staticFile, useCurrentFrame, useVideoConfig } from 'remotion';
import { Download, FileJson, WifiOff } from 'lucide-react';
import { Caption } from '../components/Caption';
import { ease } from '../lib/ease';
import { BEAT } from '../lib/time';

const POINTS = [
	{ icon: Download, text: 'Installs on your home screen' },
	{ icon: WifiOff, text: 'Opens the pages you have seen offline' },
	{ icon: FileJson, text: 'Exports a team with everything about it' },
];

/** The app on a phone; what is on its screen is a picture made by `render.mjs`. */
export const AnywhereScene = () => {
	const frame = useCurrentFrame();
	const { durationInFrames } = useVideoConfig();
	const shown = ease(frame, 4, 56);
	const leaving = ease(frame, durationInFrames - 16, 16, 'inOut');
	return (
		<AbsoluteFill>
			<div
				className='absolute top-[90px] left-[190px] overflow-hidden rounded-[74px] border-[12px] border-[#2a2a32] bg-background shadow-[0_60px_140px_-30px_rgb(0_0_0/0.95)]'
				style={{
					width: 480,
					height: 1010,
					opacity: Math.min(1, shown * 2) * (1 - leaving),
					transform: `translateY(${(1 - shown) * 700 - frame * 0.12}px) rotate(${-3 * shown}deg)`,
				}}
			>
				<Img src={staticFile('generated/phone.png')} className='w-full' />
				<div className='absolute top-4 left-1/2 h-8 w-32 -translate-x-1/2 rounded-full bg-black' />
			</div>
			<Caption
				className='top-[230px] left-[830px] w-[980px]'
				size={88}
				title='Ready for venue Wi-Fi.'
			/>
			<ul className='absolute top-[400px] left-[830px] flex flex-col gap-9'>
				{POINTS.map(({ icon: Icon, text }, index) => {
					const point = ease(frame, BEAT * (index + 1), 40);
					return (
						<li
							key={text}
							className='flex items-center gap-7 text-[42px]'
							style={{
								opacity: point * (1 - leaving),
								transform: `translateX(${(1 - point) * 80}px)`,
							}}
						>
							<span className='flex size-[84px] items-center justify-center rounded-[22px] border-2 border-border-strong bg-surface text-accent-soft'>
								<Icon size={40} />
							</span>
							{text}
						</li>
					);
				})}
			</ul>
		</AbsoluteFill>
	);
};
