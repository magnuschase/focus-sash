import { USER_AGENT, type IFetchJsonOptions } from '../http/fetchJson';
import { HttpError } from '../http/HttpError';
import { parsePokepasteId } from './fetchPokepaste';
import type { IPokepasteUpload } from './PokepasteUpload.interface';

const CREATE_URL = 'https://pokepast.es/create';

/** How much of a refusal's body is kept as its reason. */
const MAX_REASON_LENGTH = 300;

/**
 * Line breaks as a browser's form sends them. pokepast.es splits a paste into sets and lines on
 * "\r\n" only: with bare "\n" it finds no set, so it shows plain text without sprites or colours.
 */
const withCrlf = (text: string) => text.replace(/\r?\n/g, '\r\n');

/**
 * Creates a paste on pokepast.es as its own form does, and returns its link (`https://pokepast.es/
 * <id>`). pokepast.es answers 303 with the new paste's path. It is sent once and never retried: a
 * retry could create the paste twice.
 */
export const uploadPokepaste = async (
	{ paste, title = '', author = '', notes = '' }: IPokepasteUpload,
	{ fetchImpl = fetch, timeoutMs = 15_000 }: Pick<IFetchJsonOptions, 'fetchImpl' | 'timeoutMs'> = {}
): Promise<string> => {
	const response = await fetchImpl(CREATE_URL, {
		method: 'POST',
		headers: {
			'Content-Type': 'application/x-www-form-urlencoded',
			'User-Agent': USER_AGENT,
		},
		body: new URLSearchParams({
			title,
			paste: withCrlf(paste),
			author,
			notes: withCrlf(notes),
		}).toString(),
		redirect: 'manual',
		signal: AbortSignal.timeout(timeoutMs),
	});
	const location = response.headers.get('location');
	const id =
		response.status === 303 && location
			? parsePokepasteId(new URL(location, CREATE_URL).href)
			: null;
	if (!id) {
		const reason = (await response.text().catch(() => '')).trim().slice(0, MAX_REASON_LENGTH);
		throw new HttpError(CREATE_URL, response.status, reason || null);
	}
	return `https://pokepast.es/${id}`;
};
