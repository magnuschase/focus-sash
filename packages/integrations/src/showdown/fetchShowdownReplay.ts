import { fetchJson, type IFetchJsonOptions } from '../http/fetchJson';
import { ShowdownReplaySchema } from './replay.schema';
import type { IReplayRef } from './ReplayRef.interface';
import { replayUrl } from './replayUrl';

export const fetchShowdownReplay = (ref: IReplayRef, options?: IFetchJsonOptions) =>
	fetchJson(`${replayUrl(ref)}.json`, ShowdownReplaySchema, options);
