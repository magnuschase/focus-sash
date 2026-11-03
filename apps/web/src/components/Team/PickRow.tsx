import type { PickMon } from '@focus-sash/contracts';
import { MonSprites } from './MonSprites';

/** The four picks of one side: the two leads, then the two in the back. */
export const PickRow = ({ picks, size = 32 }: { picks: PickMon[]; size?: number }) => (
	<span className='inline-flex items-center gap-2'>
		<MonSprites mons={picks.slice(0, 2)} size={size} />
		{picks.length > 2 && (
			<>
				<span aria-hidden className='h-5 w-px bg-border-strong' />
				<MonSprites mons={picks.slice(2)} size={size} />
			</>
		)}
	</span>
);
