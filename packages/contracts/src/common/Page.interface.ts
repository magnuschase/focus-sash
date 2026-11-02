export interface IPage<TItem> {
	items: TItem[];
	page: number;
	pageSize: number;
	total: number;
}
