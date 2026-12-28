import type { ReactNode } from 'react';
import { AbsoluteFill, useCurrentFrame, useVideoConfig } from 'remotion';
import { BattleText } from '../components/BattleText';
import { HpPlate } from '../components/HpPlate';
import { Sash } from '../components/Picture';
import { ease } from '../lib/ease';
import { BEAT } from '../lib/time';

const MAX_HP = 157;
/** What is left after each thing the player has to look through, the last one saved by the sash. */
const HP_AFTER = [112, 71, 33, 1];
const FIRST_HIT = 7 * BEAT;
const HELD_ON = 12 * BEAT;

const LINES = [
	{ at: 10, text: 'Round 7. Game 3. You have met this team before.' },
	{ at: 4 * BEAT, text: 'So where did you write it down?' },
	{ at: HELD_ON, text: 'Venusaur hung on using its Focus Sash!' },
];

const REPLAYS = ['round 2', 'ladder', 'round 5?', 'ladder (2)', 'which game', 'ladder (3)'];

const NOTES = [
	'lost to double weather again',
	'charizard + venusaur lead into rain?',
	'save archaludon!!',
	'who had the fast grimmsnarl',
	'ask about that spread',
];

const SHEET = [
	['lead', 'W', 'L', '%'],
	['zard/venu', '12', '9', '57'],
	['chomp/grimm', '#REF!', '4', '#REF!'],
	['archa/grimm', '5', '?', '—'],
	['total', '???', '', ''],
];

const Clutter = ({
	at,
	x,
	y,
	tilt,
	width,
	title,
	children,
}: {
	at: number;
	x: number;
	y: number;
	tilt: number;
	width: number;
	title: string;
	children: ReactNode;
}) => {
	const frame = useCurrentFrame();
	const landed = ease(frame, at - 10, 26);
	const gone = ease(frame, HELD_ON - 6, 26, 'inOut');
	return (
		<div
			className='absolute overflow-hidden rounded-[18px] border-2 border-border-strong bg-surface-raised shadow-[0_50px_100px_-30px_rgb(0_0_0/0.95)]'
			style={{
				left: x,
				top: y,
				width,
				opacity: Math.min(1, landed * 2) * (1 - gone),
				transform: `translateY(${gone * 320}px) rotate(${tilt * landed + gone * tilt * 3}deg) scale(${1.5 - landed * 0.5})`,
			}}
		>
			<div className='flex items-center gap-2.5 border-b-2 border-border bg-surface px-5 py-3.5'>
				{[0, 1, 2].map((dot) => (
					<span key={dot} className='size-3.5 rounded-full bg-border-strong' />
				))}
				<span className='ml-3 font-mono text-[20px] text-muted'>{title}</span>
			</div>
			{children}
		</div>
	);
};

/** Game 3, and what the player knows about the opponent is in four different places. */
export const HookScene = () => {
	const frame = useCurrentFrame();
	const { durationInFrames } = useVideoConfig();
	const hp = HP_AFTER.reduce((left, after, index) => {
		const drained = ease(frame, FIRST_HIT + index * BEAT, 22);
		return left + (after - (HP_AFTER[index - 1] ?? MAX_HP)) * drained;
	}, MAX_HP);
	const lastHit = FIRST_HIT + (HP_AFTER.length - 1) * BEAT;
	const shake = HP_AFTER.reduce((sum, _, index) => {
		const since = frame - (FIRST_HIT + index * BEAT);
		return since >= 0 && since < 16 ? Math.sin(since * 1.9) * (16 - since) : sum;
	}, 0);
	const entered = ease(frame, 0, 40);
	const sash = ease(frame, HELD_ON, 40);
	const leaving = ease(frame, durationInFrames - 22, 22, 'inOut');

	return (
		<AbsoluteFill>
			<div
				className='absolute top-[84px] left-[150px]'
				style={{
					opacity: entered * (1 - leaving),
					transform: `translate(${(1 - entered) * -120 + shake}px, 0)`,
				}}
			>
				<HpPlate hp={hp} maxHp={MAX_HP} />
			</div>

			<Clutter at={FIRST_HIT} x={1010} y={90} tilt={3} width={760} title='replays'>
				<div className='flex flex-wrap gap-2 p-5'>
					{REPLAYS.map((name) => (
						<span
							key={name}
							className='rounded-t-lg border-2 border-b-0 border-border bg-background px-4 py-2 font-mono text-[20px] text-muted'
						>
							{`${name}  ×`}
						</span>
					))}
					<div className='h-[130px] w-full rounded-lg bg-background' />
				</div>
			</Clutter>
			<Clutter at={FIRST_HIT + BEAT} x={210} y={370} tilt={-4} width={620} title='notes.txt'>
				<div className='flex flex-col gap-2 p-6 font-mono text-[25px] leading-snug text-foreground/85'>
					{NOTES.map((note) => (
						<span key={note}>{note}</span>
					))}
				</div>
			</Clutter>
			<Clutter
				at={FIRST_HIT + 2 * BEAT}
				x={1080}
				y={400}
				tilt={-2.5}
				width={640}
				title='winrates_final_v2'
			>
				<div className='grid grid-cols-[2fr_1fr_1fr_1fr] font-mono text-[23px]'>
					{SHEET.flat().map((cell, index) => (
						<span
							key={index}
							className={`border-r-2 border-b-2 border-border px-4 py-2.5 ${cell === '#REF!' ? 'text-danger' : 'text-foreground/85'}`}
						>
							{cell || '\u00a0'}
						</span>
					))}
				</div>
			</Clutter>
			<Clutter at={lastHit} x={690} y={330} tilt={2} width={640} title='damage calc'>
				<div className='flex flex-col gap-4 p-7'>
					<span className='font-heading text-[30px] leading-tight font-semibold'>
						Heat Wave vs. Venusaur, in sun… or was it raining?
					</span>
					<span className='font-mono text-[23px] text-muted'>which spread was this for</span>
				</div>
			</Clutter>

			<div
				className='absolute top-[330px] left-1/2'
				style={{
					opacity: Math.min(1, sash * 2) * (1 - leaving),
					transform: `translateX(-50%) scale(${(2.2 - sash * 1.2) * (1 + leaving * 0.4)})`,
				}}
			>
				<div className='absolute -inset-32 rounded-full bg-[radial-gradient(closest-side,rgb(139_92_246/0.5),transparent)]' />
				<div className='relative'>{frame >= HELD_ON && <Sash size={320} />}</div>
			</div>

			<div style={{ opacity: 1 - leaving }}>
				<BattleText lines={LINES} />
			</div>
			<AbsoluteFill
				className='bg-white'
				style={{ opacity: frame >= HELD_ON ? 0.55 * (1 - ease(frame, HELD_ON, 22)) : 0 }}
			/>
		</AbsoluteFill>
	);
};
