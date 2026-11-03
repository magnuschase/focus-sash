'use client';

import { cn } from '@focus-sash/ui';
import Link from 'next/link';
import { usePathname } from 'next/navigation';

const TABS = [
	{ segment: 'games', label: 'games' },
	{ segment: 'matches', label: 'matches' },
	{ segment: 'usage', label: 'usage' },
	{ segment: 'matchups', label: 'matchups' },
	{ segment: 'moves', label: 'moves' },
	{ segment: 'members', label: 'members' },
] as const;

/** The team workspace's sections, in a row that scrolls on narrow screens. */
export const TeamTabs = ({ teamId }: { teamId: string }) => {
	const pathname = usePathname();

	return (
		<nav aria-label='Team sections' className='-mx-1 overflow-x-auto'>
			<ul className='flex min-w-max gap-1 px-1'>
				{TABS.map((tab) => {
					const href = `/teams/${teamId}/${tab.segment}`;
					const active = pathname === href || pathname.startsWith(`${href}/`);
					return (
						<li key={tab.segment}>
							<Link
								href={href}
								aria-current={active ? 'page' : undefined}
								className={cn(
									'block rounded-lg px-3 py-2 font-mono text-sm tracking-wide text-muted transition-colors hover:bg-surface-raised hover:text-foreground',
									active && 'bg-surface-raised text-foreground'
								)}
							>
								{tab.label}
							</Link>
						</li>
					);
				})}
			</ul>
		</nav>
	);
};
