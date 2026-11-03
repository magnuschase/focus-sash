import type { ImportJob } from '@focus-sash/contracts';

/** One server-sent event of the imports progress stream (Nest's MessageEvent shape). */
export interface IServerSentEvent {
	type: 'progress' | 'ping';
	data: ImportJob | '';
}
