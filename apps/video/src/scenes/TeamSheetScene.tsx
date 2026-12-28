import { AbsoluteFill, useCurrentFrame, useVideoConfig } from 'remotion';
import { Caption } from '../components/Caption';
import { TeamListPages } from '../components/TeamListPages';
import { ease } from '../lib/ease';

const PAGES = [
	{ page: 1, at: 34, x: 1205, y: 150, tilt: 7 },
	{ page: 0, at: 14, x: 880, y: 110, tilt: -4 },
];

/** The official team list as the app fills it in. */
export const TeamSheetScene = () => {
	const frame = useCurrentFrame();
	const { durationInFrames } = useVideoConfig();
	const leaving = ease(frame, durationInFrames - 16, 16, 'inOut');
	return (
		<AbsoluteFill>
			<TeamListPages>
				{(drawPage) =>
					PAGES.map(({ page, at, x, y, tilt }) => {
						const shown = ease(frame, at, 56);
						return (
							<div
								key={page}
								className='absolute w-[700px] rounded-lg shadow-[0_60px_140px_-30px_rgb(0_0_0/0.95)]'
								style={{
									left: x,
									top: y - frame * 0.22,
									opacity: Math.min(1, shown * 2) * (1 - leaving),
									transform: `translateY(${(1 - shown) * 900}px) rotate(${tilt * shown}deg)`,
								}}
							>
								{drawPage(page)}
							</div>
						);
					})
				}
			</TeamListPages>
			<Caption
				className='top-[330px] left-[100px] w-[760px]'
				size={88}
				title='Skip the handwriting.'
				detail='The official team list as a PDF, filled in from your team: one page for staff, one for opponents.'
			/>
		</AbsoluteFill>
	);
};
