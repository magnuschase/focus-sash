/** `part` as a percentage of `whole` (0–100); null when there is nothing to divide by. */
export const toPercent = (part: number, whole: number) => (whole > 0 ? (100 * part) / whole : null);
