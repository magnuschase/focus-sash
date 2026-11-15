'use client';

import { WifiOff } from 'lucide-react';
import { useOnline } from '@/lib/offline/useOnline';

/** Says the app is offline: it shows what the user saw last, and changes are not saved. */
export const OfflineBanner = () => {
	const online = useOnline();
	if (online) {
		return null;
	}
	return (
		<div className='mx-auto w-full max-w-7xl px-4 pt-3 sm:px-8'>
			<p
				role='status'
				className='flex items-start gap-2 rounded-lg border border-palette-amber/40 bg-palette-amber/10 px-3 py-2 text-sm'
			>
				<WifiOff aria-hidden className='mt-0.5 size-4 shrink-0 text-palette-amber' />
				<span>
					You&apos;re offline. You see what you saw last on this device; changes are not saved until
					you&apos;re back online.
				</span>
			</p>
		</div>
	);
};
