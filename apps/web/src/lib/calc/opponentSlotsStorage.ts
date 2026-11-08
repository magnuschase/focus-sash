import type { IOpponentSlot } from '@/lib/calc/OpponentSlot.interface';
import { OpponentSlotsSchema } from '@/lib/schemas/calc/opponentSlots.schema';

const KEY = 'focus-sash:calc-opponent-slots:v1';

/** The opponent's slots kept in this browser; a convenience, so storage failures are ignored. */
export const opponentSlotsStorage = {
	read: (): IOpponentSlot[] => {
		try {
			const parsed = OpponentSlotsSchema.safeParse(
				JSON.parse(window.localStorage.getItem(KEY) ?? '[]')
			);
			return parsed.success ? parsed.data : [];
		} catch {
			return [];
		}
	},
	write: (slots: IOpponentSlot[]) => {
		try {
			window.localStorage.setItem(KEY, JSON.stringify(slots));
		} catch {
			// Not kept: the slots still work until the page is left.
		}
	},
};
