import { findReplayLinks as findReplays, replayUrl } from '@focus-sash/integrations';

/** Canonical links of every replay in pasted text, once each, in the order they appear. */
export const findReplayLinks = (text: string) => findReplays(text).map(replayUrl);
