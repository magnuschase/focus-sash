/** Node-only helpers that read the committed fixtures/ directory (used by tests, never by the app). */
import fs from 'node:fs';
import path from 'node:path';
import type { FetchImpl, FormsTable } from '../lib';
import { fixturePathForUrl, type FixtureManifest } from './fixturePaths';

export const ROOT = path.resolve(import.meta.dirname, '../..');
const REPLAY_DIR = path.join(ROOT, 'fixtures/replays');

export function listReplayFixtures(): string[] {
	return fs.existsSync(REPLAY_DIR)
		? fs
				.readdirSync(REPLAY_DIR)
				.filter((f) => f.endsWith('.json'))
				.sort()
		: [];
}

export function readReplayFixture(file: string): {
	log: string;
	format: string;
	uploadtime: number;
} {
	return JSON.parse(fs.readFileSync(path.join(REPLAY_DIR, file), 'utf8'));
}

export function readManifest(): FixtureManifest | null {
	const p = path.join(ROOT, 'fixtures/manifest.json');
	return fs.existsSync(p) ? JSON.parse(fs.readFileSync(p, 'utf8')) : null;
}

/** fixtures/forms.json, else public/forms.json, else an empty table. */
export function readForms(): FormsTable {
	for (const rel of ['fixtures/forms.json', 'public/forms.json']) {
		const p = path.join(ROOT, rel);
		if (fs.existsSync(p)) return JSON.parse(fs.readFileSync(p, 'utf8'));
	}
	return {};
}

/** A `fetchImpl` that serves replay/paste URLs from fixtures/ instead of the network. */
export function fixtureFetch(): FetchImpl {
	return async (url) => {
		const rel = fixturePathForUrl(url);
		if (!rel) throw new Error(`No fixture mapping for ${url}`);
		const file = path.join(ROOT, rel);
		if (!fs.existsSync(file)) throw new Error(`Missing fixture ${rel} (needed for ${url})`);
		const json = JSON.parse(fs.readFileSync(file, 'utf8'));
		return { json: async () => json };
	};
}
