import { parseReplayUrl } from '../showdown/parseReplayUrl';
import type { ILinkDescription } from './LinkDescription.interface';
import { LINK_KIND } from './LinkKind.enum';

const YOUTUBE_HOSTS = new Set(['youtube.com', 'm.youtube.com', 'youtu.be']);
const DURATION = /^(?:(\d+)h)?(?:(\d+)m)?(?:(\d+)s?)?$/;

/** A YouTube start time ("754", "12m34s", "1h2m3s") as a clock, e.g. "12:34"; null without one. */
const clockOf = (start: string | null) => {
	const [, hours = '0', minutes = '0', seconds = '0'] = DURATION.exec(start ?? '') ?? [];
	const total = Number(hours) * 3600 + Number(minutes) * 60 + Number(seconds);
	if (!total) {
		return null;
	}
	const pad = (value: number) => String(value).padStart(2, '0');
	const rest = `${pad(Math.floor((total % 3600) / 60))}:${pad(total % 60)}`;
	return total >= 3600 ? `${Math.floor(total / 3600)}:${rest}` : rest.replace(/^0/, '');
};

/**
 * What a link points at, to show it without its address: a Showdown replay (and whether it is a
 * game of a best-of-3), a YouTube video (from where it starts) or a Twitch one, else its site.
 */
export const describeLink = (url: string): ILinkDescription => {
	let parsed: URL;
	try {
		parsed = new URL(url);
	} catch {
		return { kind: LINK_KIND.Web, label: url };
	}
	const host = parsed.hostname.replace(/^www\./, '');
	if (host === 'replay.pokemonshowdown.com') {
		const replay = parseReplayUrl(`${host}${parsed.pathname}`);
		if (replay) {
			const bestOf3 = /bo3-\d+$/.test(replay.id);
			return {
				kind: LINK_KIND.ShowdownReplay,
				label: bestOf3 ? 'Showdown replay · Bo3' : 'Showdown replay',
			};
		}
	}
	if (YOUTUBE_HOSTS.has(host)) {
		const start = clockOf(parsed.searchParams.get('t') ?? parsed.searchParams.get('start'));
		return { kind: LINK_KIND.Video, label: start ? `YouTube · from ${start}` : 'YouTube' };
	}
	if (host === 'twitch.tv' || host.endsWith('.twitch.tv')) {
		return { kind: LINK_KIND.Video, label: 'Twitch' };
	}
	return { kind: LINK_KIND.Web, label: host };
};
