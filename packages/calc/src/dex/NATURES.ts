import natures from '../data/natures.json';

/** Each nature's raised and lowered stat; a neutral one has neither. */
export const NATURES = natures as unknown as Record<string, [string, string]>;
