import type { IReplayRef } from './ReplayRef.interface';

export const SHOWDOWN_REPLAY_HOST = 'https://replay.pokemonshowdown.com';

/** Canonical link to a replay; private replays carry their password as `-<password>pw`. */
export const replayUrl = ({ id, password }: IReplayRef) =>
	`${SHOWDOWN_REPLAY_HOST}/${id}${password ? `-${password}pw` : ''}`;
