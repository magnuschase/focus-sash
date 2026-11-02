import { Card, MonoLabel } from '@focus-sash/ui';
import { Download } from 'lucide-react';
import Link from 'next/link';

/** The "limitless-import.ts" editor-window panel from the mock-up. */
export const LimitlessPanel = () => (
	<Card className='flex flex-col gap-6 border-accent/30 p-0 shadow-glow sm:p-0 select-none'>
		<header className='flex items-center justify-between rounded-t-card bg-surface-raised px-6 py-3'>
			<span className='flex items-center gap-2' aria-hidden>
				<span className='size-3 rounded-full bg-[#f6a2a2]' />
				<span className='size-3 rounded-full bg-[#4a86a8]' />
				<span className='size-3 rounded-full bg-accent-soft' />
			</span>
			<span className='text-sm text-foreground'>limitless-import.ts</span>
			<MonoLabel className='text-accent-soft'>● stage 5</MonoLabel>
		</header>
		<div className='flex flex-1 flex-col gap-6 px-6 pb-6 sm:px-8 sm:pb-8'>
			<h3 className='font-heading text-2xl font-semibold tracking-tight'>Limitless Tour Import</h3>
			<p className='text-sm leading-relaxed text-muted'>
				Fetches swiss rounds &amp; top cut, opponent pairings and open team sheets directly into
				match notes for manual bring/lead verification.
			</p>
			<div className='flex flex-col gap-2'>
				<MonoLabel>Tournament URL or ID</MonoLabel>
				<p className='rounded-lg bg-background px-4 py-3 text-sm text-subtle'>
					&gt; https://play.limitlesstcg.com/tournament/…
				</p>
			</div>
			<Link
				href='/tours'
				className='mt-auto flex items-center justify-between rounded-lg bg-accent px-5 py-3.5 text-sm text-white shadow-glow transition-colors hover:bg-accent-strong'
			>
				<span className='flex items-center gap-2'>
					<Download aria-hidden className='size-4' />+ Import Tour Matches
				</span>
				<MonoLabel className='text-white/70'>soon</MonoLabel>
			</Link>
		</div>
	</Card>
);
