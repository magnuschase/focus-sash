export type StatName = 'hp' | 'atk' | 'def' | 'spa' | 'spd' | 'spe';

/** Only the stats a paste actually sets, e.g. { hp: 4, spa: 252, spe: 252 }. */
export type StatSpread = Partial<Record<StatName, number>>;
