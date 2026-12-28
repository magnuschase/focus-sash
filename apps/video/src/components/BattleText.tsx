import { useCurrentFrame } from 'remotion';
import { ease } from '../lib/ease';

const LETTERS_PER_FRAME = 0.75;

/** The box a battle tells its story in, letter by letter; each line replaces the one before it. */
export const BattleText = ({ lines }: { lines: Array<{ at: number; text: string }> }) => {
	const frame = useCurrentFrame();
	const line = lines.filter(({ at }) => at <= frame).at(-1);
	const shown = ease(frame, 0, 30);
	const letters = line ? Math.floor((frame - line.at) * LETTERS_PER_FRAME) : 0;
	return (
		<div
			className='absolute inset-x-[150px] bottom-[76px] flex h-[190px] items-center rounded-[26px] border-2 border-border-strong bg-surface px-16 shadow-[0_40px_100px_-30px_rgb(0_0_0/0.9)]'
			style={{ opacity: shown, transform: `translateY(${(1 - shown) * 60}px)` }}
		>
			<p className='font-heading text-[58px] font-semibold tracking-tight text-foreground'>
				{line?.text.slice(0, letters)}
			</p>
			{line && letters >= line.text.length && (
				<span
					className='absolute right-12 bottom-9 size-0 border-x-[13px] border-t-[17px] border-x-transparent border-t-accent-soft'
					style={{ transform: `translateY(${Math.sin(frame / 7) * 5}px)` }}
				/>
			)}
		</div>
	);
};
