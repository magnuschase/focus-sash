import { useContext, useMemo } from 'react';
import { RouteContext } from './RouteContext';

const stay = () => undefined;
const ROUTER = {
	push: stay,
	replace: stay,
	prefetch: stay,
	back: stay,
	forward: stay,
	refresh: stay,
};

/** Stands in for `next/navigation`: the scene says which page is open. */
export const useRouter = () => ROUTER;

export const usePathname = () => useContext(RouteContext).split('?')[0] ?? '/';

export const useSearchParams = () => {
	const search = useContext(RouteContext).split('?')[1] ?? '';
	return useMemo(() => new URLSearchParams(search), [search]);
};

export const redirect = stay;
