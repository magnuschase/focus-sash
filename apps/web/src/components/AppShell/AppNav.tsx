'use client';

import { Dock } from '@focus-sash/ui';
import {
	Calculator,
	Download,
	House,
	Swords,
	Trophy,
	UserRound,
	type LucideIcon,
} from 'lucide-react';
import { usePathname, useRouter } from 'next/navigation';
import { NAV_ITEMS, isNavItemActive, type NavHref } from '@/lib/navigation';

const ICON_SIZE = 18;

const ICON_BY_HREF: Record<NavHref, LucideIcon> = {
	'/': House,
	'/team': Swords,
	'/import': Download,
	'/tours': Trophy,
	'/calc': Calculator,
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
			items={NAV_ITEMS.map((item) => {
				const Icon = ICON_BY_HREF[item.href];
				return {
					icon: <Icon size={ICON_SIZE} />,
					label: item.label,
					active: isNavItemActive(item, pathname),
					onClick: () => router.push(item.href),
				};
			})}
		/>
	);
};
