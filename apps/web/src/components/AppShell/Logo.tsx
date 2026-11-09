import { cn } from '@focus-sash/ui';
import Image from 'next/image';
import Link from 'next/link';

/** The logo, linking home. */
export const Logo = ({ className }: { className?: string }) => (
	<Link
		href='/'
		className={cn(
			'flex items-center gap-2.5 font-sans text-xl font-semibold tracking-tight sm:text-2xl',
			className
		)}
	>
		<Image
			src='/focus-sash-sprite-sv.png'
			alt=''
			width={36}
			height={36}
			priority
			className='size-8 sm:size-9'
		/>
		FOCUS_SASH
		<span className='rounded bg-surface-raised px-1.5 py-0.5 font-mono text-xs text-muted'>
			v1.0
		</span>
	</Link>
);
