import type { ReactNode } from 'react';
import { PageBackground } from '@/components/Background/PageBackground';
import { SiteLinks } from '@/components/Public/SiteLinks';

const AuthLayout = ({ children }: { children: ReactNode }) => (
	<main className='flex min-h-dvh flex-col items-center justify-center gap-10 px-4 py-16'>
		<PageBackground variant='waves' />
		<p className='font-sans text-2xl font-semibold tracking-tight'>
			FOCUS_SASH
			<span className='ml-2 rounded bg-surface-raised px-1.5 py-0.5 font-mono text-xs text-muted'>
				v1.0
			</span>
		</p>
		{children}
		<SiteLinks className='w-full max-w-md rounded-card border border-border/70 bg-surface/85 px-6 py-4 text-foreground backdrop-blur' />
	</main>
);

export default AuthLayout;
