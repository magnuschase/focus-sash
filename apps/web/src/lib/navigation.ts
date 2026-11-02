export const NAV_ITEMS = [
	{ href: '/', label: 'home' },
	{ href: '/notes', label: 'notes' },
	{ href: '/sd', label: 'showdown' },
	{ href: '/tours', label: 'tours' },
	{ href: '/matchups', label: 'matchups' },
	{ href: '/usage', label: 'usage' },
	{ href: '/user', label: 'account' },
] as const;

export type NavHref = (typeof NAV_ITEMS)[number]['href'];

export const isNavItemActive = (href: string, pathname: string) =>
	href === '/' ? pathname === '/' : pathname === href || pathname.startsWith(`${href}/`);
