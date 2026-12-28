const HOUR_MS = 60 * 60 * 1000;
const DAY_MS = 24 * HOUR_MS;

export const MAX_PER_HOUR = 3;
export const MAX_PER_DAY = 8;

/** `Ash+vgc@example.com` lands in the inbox of `ash@example.com`. */
const toInbox = (email: string) => email.toLowerCase().replace(/\+[^@]*(?=@)/, '');

/**
 * Keeps the app from flooding someone's inbox, whoever asks and from wherever: a few messages of
 * each kind per address. Counted per kind, so sign-ups cannot use up someone's password resets, and
 * in memory, as the app runs one API.
 */
export const createMailLimiter = () => {
	const sentAt = new Map<string, number[]>();

	const forgetOld = (now: number) =>
		sentAt.forEach((times, key) => {
			if (times.every((time) => now - time >= DAY_MS)) {
				sentAt.delete(key);
			}
		});

	return {
		/** Whether one more message may go out now; counts it if so. */
		take: (kind: string, email: string, at: Date) => {
			const now = at.getTime();
			forgetOld(now);
			const key = `${kind}:${toInbox(email)}`;
			const today = (sentAt.get(key) ?? []).filter((time) => now - time < DAY_MS);
			const lastHour = today.filter((time) => now - time < HOUR_MS);
			if (today.length >= MAX_PER_DAY || lastHour.length >= MAX_PER_HOUR) {
				return false;
			}
			sentAt.set(key, [...today, now]);
			return true;
		},
	};
};
