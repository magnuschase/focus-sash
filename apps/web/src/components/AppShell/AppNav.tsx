'use client';

import { FloatingNav } from '@focus-sash/ui';
import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { NAV_ITEMS, isNavItemActive } from '@/lib/navigation';

export const AppNav = () => {
	const pathname = usePathname();
	return (
		<FloatingNav
			linkComponent={Link}
			items={NAV_ITEMS.map((item) => ({ ...item, active: isNavItemActive(item.href, pathname) }))}
		/>
	);
};
