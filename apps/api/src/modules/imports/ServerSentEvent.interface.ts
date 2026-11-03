import type { ImportJob } from '@focus-sash/contracts';

/** One server-sent event of an import's progress stream (Nest's MessageEvent shape). */
export interface IServerSentEvent {
	type: 'progress' | 'ping';
	data: ImportJob | '';
}
