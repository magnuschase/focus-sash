import type { Archetype, Format } from '@focus-sash/contracts';
import { formatLabelOf } from './formats';

/**
 * How many of the user's matches an archetype tags: in one regulation when given, else in all, told
 * apart when it tags matches of several.
 */
export const describeTaggedMatches = (
	{ matches, matchesByFormat }: Pick<Archetype, 'matches' | 'matchesByFormat'>,
	formats: Format[],
	formatId?: string
) => {
	const total = formatId
		? (matchesByFormat.find((entry) => entry.formatId === formatId)?.matches ?? 0)
		: matches;
	const tagged = `${total} ${total === 1 ? 'match' : 'matches'} tagged`;
	return formatId || matchesByFormat.length < 2
		? tagged
		: `${tagged} (${matchesByFormat
				.map((entry) => `${formatLabelOf(formats, entry.formatId)}: ${entry.matches}`)
				.join(', ')})`;
};
