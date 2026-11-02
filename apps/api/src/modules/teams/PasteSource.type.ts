import type { Pokepaste } from '@focus-sash/integrations';

export type PasteSource = (pasteId: string) => Promise<Pokepaste>;
