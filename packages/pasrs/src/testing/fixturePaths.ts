// Fixture path mapping copied from the PASRS dashboard (src/net/fixtures.ts), without the zip export.

const REPLAY_RE = /^https?:\/\/replay\.pokemonshowdown\.com\/([^/?#]+)\.json$/;
const PASTE_RE = /^https?:\/\/pokepast\.es\/([^/?#]+)\/json$/;

/**
 * Where a cached URL lives on disk as a fixture, relative to the project root.
 * Shared by the "Download fixtures" button and the offline tests so both agree.
 */
export function fixturePathForUrl(url: string): string | null {
	const r = REPLAY_RE.exec(url);
	if (r) return `fixtures/replays/${r[1]}.json`;
	const p = PASTE_RE.exec(url);
	if (p) return `fixtures/pastes/${p[1]}.json`;
	return null;
}

/** Written next to the fixtures so the golden test knows the inputs and their order. */
export interface FixtureManifest {
	createdAt?: string;
	/** Replay URLs exactly as entered, in order (order matters for Bo3 set grouping). */
	urls: string[];
	altNames: string[];
	pasteUrl: string;
}
