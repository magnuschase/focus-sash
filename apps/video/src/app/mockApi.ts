import type { IDemo } from './DemoContext';
import { demoState } from './demoState';

const API_BASE_PATH = '/api/v1';

/** One spelling for the same question, however its query was put together. */
const normalize = (url: string) => {
	const [path = '', search = ''] = url.split('?');
	const params = [...new URLSearchParams(search)].map((pair) => pair.join('='));
	return params.length ? `${path}?${params.sort().join('&')}` : path;
};

const json = (body: unknown, status = 200) =>
	new Response(JSON.stringify(body), {
		status,
		headers: { 'Content-Type': 'application/json' },
	});

interface ITournaments {
	items: Array<{ id: string; entry: { followed: boolean } }>;
}

const withFollowed = (page: ITournaments) => ({
	...page,
	items: page.items.map((item) =>
		demoState.followed.has(item.id) ? { ...item, entry: { ...item.entry, followed: true } } : item
	),
});

/**
 * Answers the app's API calls from the captured answers, so its pages load their data as they always do.
 * Following a tournament is the one change it remembers. Everything else goes to the network.
 */
export const mockApi = (demo: IDemo) => {
	const answers = new Map(
		Object.entries(demo.answers).map(([url, answer]) => [normalize(url), answer])
	);
	const network = window.fetch.bind(window);

	window.fetch = async (input, init) => {
		const url = input instanceof Request ? input.url : String(input);
		const at = url.indexOf(API_BASE_PATH);
		if (at < 0) {
			return network(input, init);
		}
		const path = normalize(url.slice(at + API_BASE_PATH.length));
		const following = /^\/tournaments\/([^/]+)\/follow$/.exec(path)?.[1];
		if (init?.method === 'POST' && following) {
			demoState.followed.add(following);
			return new Response(null, { status: 204 });
		}
		if (!answers.has(path)) {
			// eslint-disable-next-line no-console
			console.error(`[demo] no captured answer for ${path}`);
			return json({ error: { code: 'NOT_FOUND', message: path, requestId: 'demo' } }, 404);
		}
		const answer = answers.get(path);
		return json(path.startsWith('/tournaments?') ? withFollowed(answer as ITournaments) : answer);
	};
	const ownStorage = Object.getOwnPropertyDescriptor(window, 'localStorage');
	Object.defineProperty(window, 'localStorage', {
		configurable: true,
		value: demoState.storage,
	});

	return () => {
		window.fetch = network;
		if (ownStorage) {
			Object.defineProperty(window, 'localStorage', ownStorage);
		}
	};
};
