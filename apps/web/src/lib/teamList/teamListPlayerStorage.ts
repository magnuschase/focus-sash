import {
	TeamListPlayerSchema,
	type TeamListPlayer,
} from '@/lib/schemas/teamList/teamListForm.schema';

const KEY = 'focus-sash:team-list-player:v1';

/**
 * The player's details for the next team sheet, only in this browser; a convenience, so storage
 * failures are ignored. They are personal (a date of birth), so signing out forgets them.
 */
export const teamListPlayerStorage = {
	read: (): TeamListPlayer | null => {
		try {
			const parsed = TeamListPlayerSchema.safeParse(
				JSON.parse(window.localStorage.getItem(KEY) ?? 'null')
			);
			return parsed.success ? parsed.data : null;
		} catch {
			return null;
		}
	},
	write: (player: TeamListPlayer) => {
		try {
			window.localStorage.setItem(KEY, JSON.stringify(player));
		} catch {
			// Not kept: they are typed again next time.
		}
	},
	forget: () => {
		try {
			window.localStorage.removeItem(KEY);
		} catch {
			// Without storage there is nothing to forget.
		}
	},
};
