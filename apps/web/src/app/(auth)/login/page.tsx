import type { Metadata } from 'next';
import { Suspense } from 'react';
import { ClearOfflineData } from '@/components/Auth/ClearOfflineData';
import { LoginForm } from '@/components/Auth/LoginForm';
import { PageBackground } from '@/components/Background/PageBackground';
import { SiteLinks } from '@/components/Public/SiteLinks';

export const metadata: Metadata = { title: 'Sign in' };

const LoginPage = () => (
	<main className='flex min-h-dvh flex-col items-center justify-center gap-10 px-4 py-16'>
		<PageBackground variant='waves' />
		<ClearOfflineData />
		<p className='font-sans text-2xl font-semibold tracking-tight'>
			FOCUS_SASH
			<span className='ml-2 rounded bg-surface-raised px-1.5 py-0.5 font-mono text-xs text-muted'>
				v1.0
			</span>
		</p>
		<Suspense>
			<LoginForm />
		</Suspense>
		<SiteLinks className='w-full max-w-md rounded-card border border-border/70 bg-surface/85 px-6 py-4 text-foreground backdrop-blur' />
	</main>
);

export default LoginPage;
