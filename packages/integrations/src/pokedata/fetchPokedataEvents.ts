import { fetchText, type IFetchJsonOptions } from '../http/fetchJson';
import { parsePokedataEvents } from './parsePokedataEvents';
import { pokedataUrl } from './pokedataUrl';

/** Every VGC tournament on Pokedata, newest first. */
export const fetchPokedataEvents = async (options?: IFetchJsonOptions) => {
	const events = parsePokedataEvents(await fetchText(pokedataUrl('/'), options));
	if (!events.length) {
		throw new Error('Pokedata’s standings page has no tournaments we can read');
	}
	return events;
};
