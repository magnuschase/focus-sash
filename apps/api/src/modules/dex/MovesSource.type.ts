import type { IMoveRecord } from '@focus-sash/integrations';

export type MovesSource = () => Promise<IMoveRecord[]>;
