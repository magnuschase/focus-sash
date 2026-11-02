import type { ISpeciesRecord } from '@focus-sash/integrations';

export type SpeciesSource = () => Promise<ISpeciesRecord[]>;
