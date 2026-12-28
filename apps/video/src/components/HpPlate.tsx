import { cn } from '@focus-sash/ui';
import { BigSprite } from './Picture';

const barColor = (share: number) => {
	if (share > 0.5) {
		return 'bg-emerald-400';
	}
	return share > 0.2 ? 'bg-amber-400' : 'bg-red-400';
};

/** A Pokémon's plate in battle: who it is and how much HP it has left. */
export const HpPlate = ({ hp, maxHp }: { hp: number; maxHp: number }) => {
	const share = hp / maxHp;
	return (
		<div className='flex items-center gap-8 rounded-[26px] border-2 border-border-strong bg-surface py-5 pr-12 pl-6 shadow-[0_40px_100px_-30px_rgb(0_0_0/0.9)]'>
			<BigSprite spriteId='venusaur' size={170} />
			<div className='flex w-[560px] flex-col gap-4'>
				<div className='flex items-baseline justify-between'>
					<span className='font-heading text-[46px] leading-none font-bold'>Venusaur</span>
					<span className='font-mono text-[26px] text-muted'>Lv. 50</span>
				</div>
				<div className='h-7 overflow-hidden rounded-full border-2 border-border-strong bg-background'>
					<div
						className={cn('h-full rounded-full', barColor(share))}
						style={{ width: `${Math.max(share * 100, 1.6)}%` }}
					/>
				</div>
				<span className='self-end font-mono text-[34px] leading-none'>
					{Math.round(hp)}
					<span className='text-muted'>{` / ${maxHp}`}</span>
				</span>
			</div>
		</div>
	);
};
