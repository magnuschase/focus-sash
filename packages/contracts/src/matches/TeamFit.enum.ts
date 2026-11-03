/** How an imported match's six, as team preview shows it, fits the user's teams. */
export const TEAM_FIT = {
	/** It is the six of the team the match is filed under. */
	Team: 'TEAM',
	/** It is the six of another of the user's teams. */
	OtherTeam: 'OTHER_TEAM',
	/** None of the user's teams has this six. */
	None: 'NONE',
} as const;

export type TeamFit = (typeof TEAM_FIT)[keyof typeof TEAM_FIT];
