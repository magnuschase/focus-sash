export const NAV_ITEMS = [
	{ href: '/', label: 'home' },
	{ href: '/notes', label: 'notes' },
	{ href: '/sd', label: 'sd' },
	{ href: '/tours', label: 'tours' },
	{ href: '/matchups', label: 'matchups' },
	{ href: '/usage', label: 'usage' },
	{ href: '/user', label: 'user' },
] as const;

export const isNavItemActive = (href: string, pathname: string) =>
	href === '/' ? pathname === '/' : pathname === href || pathname.startsWith(`${href}/`);
