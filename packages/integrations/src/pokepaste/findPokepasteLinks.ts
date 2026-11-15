import { parsePokepasteId } from './fetchPokepaste';

const TOKEN_SEPARATORS = /[\s,;"'`<>()[\]{}|]+/;
const TRAILING_PUNCTUATION = /[.!:]+$/;

/**
 * Finds every pokepast.es link in pasted text (a list of links, a column of a spreadsheet, a page
 * of HTML), as `https://pokepast.es/<id>`, once each, in the order they appear.
 */
export const findPokepasteLinks = (text: string): string[] => [
	...new Set(
		text.split(TOKEN_SEPARATORS).flatMap((token) => {
			const id = parsePokepasteId(token.replace(TRAILING_PUNCTUATION, ''));
			return id ? [`https://pokepast.es/${id}`] : [];
		})
	),
];
