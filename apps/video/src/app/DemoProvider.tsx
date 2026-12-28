import { useEffect, useState, type ReactNode } from 'react';
import { cancelRender, continueRender, delayRender, staticFile } from 'remotion';
import { DemoContext, type IDemo } from './DemoContext';
import { mockApi } from './mockApi';

/** Loads the captured answers and serves them to the app's pages below. */
export const DemoProvider = ({ children }: { children: ReactNode }) => {
	const [demo, setDemo] = useState<IDemo | null>(null);
	const [handle] = useState(() => delayRender('Loading the demo data'));

	useEffect(() => {
		let restore: (() => void) | undefined;
		fetch(staticFile('demo/api.json'))
			.then((response) => {
				if (!response.ok) {
					throw new Error('public/demo/api.json is missing: see README.md for how to capture it.');
				}
				return response.json() as Promise<IDemo>;
			})
			.then((loaded) => {
				restore = mockApi(loaded);
				setDemo(loaded);
				continueRender(handle);
			})
			.catch(cancelRender);
		return () => restore?.();
	}, [handle]);

	return demo && <DemoContext.Provider value={demo}>{children}</DemoContext.Provider>;
};
