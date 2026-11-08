export const NAV_ITEMS = [
	{ href: '/', label: 'home' },
	// The active team's workspace; any team's workspace keeps it lit.
	{ href: '/team', label: 'team', alsoActiveOn: ['/teams'] },
	{ href: '/import', label: 'import' },
	{ href: '/tours', label: 'tours' },
	{ href: '/calc', label: 'calc' },
	{ href: '/user', label: 'account' },
] as const;

export type NavHref = (typeof NAV_ITEMS)[number]['href'];

const isUnder = (prefix: string, pathname: string) =>
	pathname === prefix || pathname.startsWith(`${prefix}/`);

export const isNavItemActive = (item: (typeof NAV_ITEMS)[number], pathname: string) =>
	item.href === '/'
		? pathname === '/'
		: [item.href, ...('alsoActiveOn' in item ? item.alsoActiveOn : [])].some((prefix) =>
				isUnder(prefix, pathname)
			);
