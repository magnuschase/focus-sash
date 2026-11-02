import { fetchText, type IFetchJsonOptions } from '../http/fetchJson';
import { parseShowdownItems } from './parseShowdownItems';

export const SHOWDOWN_ITEMS_URL = 'https://play.pokemonshowdown.com/data/items.js';

export const fetchShowdownItems = async (options?: IFetchJsonOptions) =>
	parseShowdownItems(await fetchText(SHOWDOWN_ITEMS_URL, options));
