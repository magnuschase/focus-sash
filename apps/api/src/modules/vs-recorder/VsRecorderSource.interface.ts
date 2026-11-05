import type { VsRecorderExport } from '@focus-sash/contracts';

/** Reads teams shared on VS Recorder; tests swap in recorded data. */
export interface IVsRecorderSource {
	/** The export shared under a code. */
	exportByCode(code: string): Promise<VsRecorderExport>;
}
