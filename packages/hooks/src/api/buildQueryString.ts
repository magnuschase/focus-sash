export type QueryValue = string | number | boolean | null | undefined;
export type QueryParams = Record<string, QueryValue | QueryValue[]>;

/** `{ page: 2, archetypeId: ['a', 'b'], q: undefined }` → `?page=2&archetypeId=a&archetypeId=b` */
export const buildQueryString = (params: QueryParams = {}) => {
	const search = new URLSearchParams();
	Object.entries(params).forEach(([key, value]) => {
		const values = Array.isArray(value) ? value : [value];
		values
			.filter((item) => item !== undefined && item !== null && item !== '')
			.forEach((item) => search.append(key, String(item)));
	});
	const query = search.toString();
	return query ? `?${query}` : '';
};
