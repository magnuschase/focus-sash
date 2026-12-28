import { AbsoluteFill, useCurrentFrame, useVideoConfig } from 'remotion';
import { BattleText } from '../components/BattleText';
import { HpPlate } from '../components/HpPlate';
import { Sash } from '../components/Picture';
import { ease } from '../lib/ease';
import { BAR } from '../lib/time';

const MAX_HP = 157;
const LOGO_AT = BAR + 60;
const LINES = [{ at: 8, text: 'Round 7. Game 1. This time you have your notes.' }];

/** Back in game 1, at full health; then where to find the app. */
export const OutroScene = () => {
	const frame = useCurrentFrame();
	const { durationInFrames } = useVideoConfig();
	const entered = ease(frame, 0, 36);
	const away = ease(frame, LOGO_AT - 20, 20, 'inOut');
	const logo = ease(frame, LOGO_AT, 44);
	const link = ease(frame, LOGO_AT + 24, 44);
	const fade = ease(frame, durationInFrames - 30, 30, 'inOut');
	return (
		<AbsoluteFill>
			<AbsoluteFill style={{ opacity: 1 - away, transform: `translateY(${-away * 50}px)` }}>
				<div
					className='absolute top-[250px] left-1/2'
					style={{
						opacity: entered,
						transform: `translateX(-50%) scale(${1.25 * (0.94 + entered * 0.06)})`,
					}}
				>
					<HpPlate hp={1 + (MAX_HP - 1) * ease(frame, 24, 70, 'inOut')} maxHp={MAX_HP} />
				</div>
				<BattleText lines={LINES} />
			</AbsoluteFill>
			<AbsoluteFill className='items-center justify-center'>
				<div
					className='flex items-center gap-10'
					style={{ opacity: logo, transform: `scale(${1.15 - logo * 0.15})` }}
				>
					<Sash size={180} />
					<span className='font-heading text-[150px] leading-none font-bold tracking-tighter'>
						Focus Sash
					</span>
				</div>
				<span
					className='mt-14 rounded-full bg-accent px-14 py-6 font-heading text-[52px] leading-none font-semibold text-white'
					style={{ opacity: link, transform: `translateY(${(1 - link) * 40}px)` }}
				>
					focus-sash.com
				</span>
			</AbsoluteFill>
			<AbsoluteFill className='bg-background' style={{ opacity: fade }} />
		</AbsoluteFill>
	);
};
