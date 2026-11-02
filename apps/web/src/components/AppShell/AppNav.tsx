'use client';

import { Dock } from '@focus-sash/ui';
import {
	BarChart3,
	Gamepad2,
	House,
	LayoutGrid,
	NotebookPen,
	Trophy,
	UserRound,
	type LucideIcon,
} from 'lucide-react';
import { usePathname, useRouter } from 'next/navigation';
import { NAV_ITEMS, isNavItemActive, type NavHref } from '@/lib/navigation';

const ICON_SIZE = 18;

const ICON_BY_HREF: Record<NavHref, LucideIcon> = {
	'/': House,
	'/notes': NotebookPen,
	'/sd': Gamepad2,
	'/tours': Trophy,
	'/matchups': LayoutGrid,
	'/usage': BarChart3,
	'/user': UserRound,
};

/** Bottom navigation: the React Bits dock. */
export const AppNav = () => {
	const router = useRouter();
	const pathname = usePathname();

	return (
		<Dock
			panelHeight={68}
			baseItemSize={50}
			magnification={70}
			items={NAV_ITEMS.map(({ href, label }) => {
				const Icon = ICON_BY_HREF[href];
				return {
					icon: <Icon size={ICON_SIZE} />,
					label,
					active: isNavItemActive(href, pathname),
					onClick: () => router.push(href),
				};
			})}
		/>
	);
};
