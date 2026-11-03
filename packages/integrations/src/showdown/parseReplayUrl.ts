import type { IReplayRef } from './ReplayRef.interface';

// Optional server prefix (e.g. "smogtours-"), format id, battle number, optional "-<password>pw".
const REPLAY_ID = /^((?:[a-z0-9]+-)?[a-z0-9]+-\d+)(?:-([a-z0-9]+)pw)?$/;
const REPLAY_URL =
	/^(?:https?:\/\/)?replay\.pokemonshowdown\.com\/([a-z0-9-]+?)(?:\.(?:json|log))?\/?(?:\?p[12])?$/;

/**
 * Reads a replay link (`https://replay.pokemonshowdown.com/<id>[-<password>pw][?p2]`, also `.json` / `.log`)
 * or a bare replay id. Returns null for anything else.
 */
export const parseReplayUrl = (input: string): IReplayRef | null => {
	const text = input.trim().toLowerCase();
	const path = REPLAY_URL.exec(text)?.[1] ?? text;
	const match = REPLAY_ID.exec(path);
	if (!match?.[1]) {
		return null;
	}
	return { id: match[1], password: match[2] ?? null };
};
