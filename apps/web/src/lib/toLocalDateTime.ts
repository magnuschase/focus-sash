/** A date as a `datetime-local` input shows it in the user's time zone, e.g. "2026-11-03T14:30". */
export const toLocalDateTime = (date: Date) => {
	const pad = (value: number) => String(value).padStart(2, '0');
	return `${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(date.getDate())}T${pad(date.getHours())}:${pad(date.getMinutes())}`;
};
