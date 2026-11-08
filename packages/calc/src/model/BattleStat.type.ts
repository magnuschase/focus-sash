import type { StatName } from './StatName.type';

export type BattleStat = Exclude<StatName, 'hp'>;
