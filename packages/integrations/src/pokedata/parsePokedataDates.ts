import type { IPokedataDates } from './PokedataDates.interface';

/** "November 7, 2026", "October 9-11, 2026" or "October 31-November 1, 2026". */
const DATES = /^([A-Za-z]+) (\d{1,2})(?:-(?:([A-Za-z]+) )?(\d{1,2}))?, (\d{4})$/;

const noon = (month: string, day: string, year: string) =>
	new Date(`${month} ${day}, ${year} 12:00:00 UTC`);

/** The days Pokedata gives for a tournament; null when it words them in another way. */
export const parsePokedataDates = (text: string): IPokedataDates | null => {
	const found = DATES.exec(text.trim());
	if (!found) {
		return null;
	}
	const [, month = '', day = '', endMonth, endDay, year = ''] = found;
	const startsAt = noon(month, day, year);
	const endsAt = noon(endMonth ?? month, endDay ?? day, year);
	return Number.isNaN(startsAt.getTime()) || Number.isNaN(endsAt.getTime())
		? null
		: { startsAt, endsAt };
};
