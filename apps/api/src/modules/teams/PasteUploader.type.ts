import type { IPokepasteUpload } from '@focus-sash/integrations';

/** Creates a paste and returns its link. */
export type PasteUploader = (upload: IPokepasteUpload) => Promise<string>;
