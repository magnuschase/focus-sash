/** Limitless Play's public API (no key needed). */
export const LIMITLESS_API = 'https://play.limitlesstcg.com/api';

/** A Limitless API endpoint with its query string, e.g. `/tournaments?game=VGC`. */
export const limitlessApiUrl = (
	path: string,
	query: Record<string, string | number | undefined> = {}
) => {
	const params = new URLSearchParams(
		Object.entries(query).flatMap(([key, value]): Array<[string, string]> =>
			value === undefined ? [] : [[key, String(value)]]
		)
	);
	const search = params.toString();
	return `${LIMITLESS_API}${path}${search ? `?${search}` : ''}`;
};
