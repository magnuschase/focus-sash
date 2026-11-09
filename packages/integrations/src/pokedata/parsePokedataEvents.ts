import { parsePokedataDates } from './parsePokedataDates';
import type { IPokedataEvent } from './PokedataEvent.interface';

const VGC_EVENT =
	/class="tournament vg"[\s\S]*?class="title">([^<]+)<[\s\S]*?class="dates">([^<]+)<[\s\S]*?name="id" value="(\d+)"/g;

/** The VGC tournaments on Pokedata's standings page, which has no JSON version, newest first. */
export const parsePokedataEvents = (html: string): IPokedataEvent[] =>
	[...html.matchAll(VGC_EVENT)]
		.flatMap(([, name = '', dates = '', id = '']) => {
			const days = parsePokedataDates(dates);
			return days ? [{ id, name: name.trim(), ...days }] : [];
		})
		.sort((a, b) => b.startsAt.getTime() - a.startsAt.getTime());
