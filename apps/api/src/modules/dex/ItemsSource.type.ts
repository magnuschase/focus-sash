import type { IItemRecord } from '@focus-sash/integrations';

export type ItemsSource = () => Promise<IItemRecord[]>;
