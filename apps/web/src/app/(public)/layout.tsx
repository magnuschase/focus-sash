import { Button } from '@focus-sash/ui';
import Link from 'next/link';
import type { ReactNode } from 'react';
import { Logo } from '@/components/AppShell/Logo';
import { PageBackground } from '@/components/Background/PageBackground';
import { SiteLinks } from '@/components/Public/SiteLinks';

/** Pages anyone can read, signed in or not. */
const PublicLayout = ({ children }: { children: ReactNode }) => (
	<div className='flex min-h-dvh flex-col'>
		<PageBackground variant='grid' />
		<header className='flex items-center justify-between gap-4 px-4 py-4 sm:px-6 md:py-5'>
			<Logo />
			<Button asChild variant='secondary' size='sm'>
				<Link href='/'>Open the app</Link>
			</Button>
		</header>
		<main className='mx-auto w-full max-w-3xl flex-1 px-4 py-8 sm:px-8'>{children}</main>
		<footer className='px-4 pb-8 pt-4'>
			<SiteLinks />
		</footer>
	</div>
);

export default PublicLayout;
