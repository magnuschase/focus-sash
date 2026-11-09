import { cn } from '@focus-sash/ui';
import Link from 'next/link';
import { OPERATOR } from '@/lib/operator';

const LINKS = [
	{ href: '/about', label: 'About' },
	{ href: '/privacy', label: 'Privacy Policy' },
	{ href: '/terms', label: 'Terms and Conditions' },
] as const;

/** Links to the pages anyone can read, signed in or not. */
export const SiteLinks = ({ className }: { className?: string }) => (
	<nav
		aria-label='About this site'
		className={cn('flex flex-wrap justify-center gap-x-6 gap-y-2 text-sm text-muted', className)}
	>
		{LINKS.map(({ href, label }) => (
			<Link key={href} href={href} className='hover:text-foreground hover:underline'>
				{label}
			</Link>
		))}
		<a
			href={OPERATOR.website}
			target='_blank'
			rel='noreferrer'
			className='basis-full text-center hover:text-foreground hover:underline'
		>
			Made with ❤️ by {OPERATOR.name}
		</a>
	</nav>
);
