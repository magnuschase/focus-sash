/** How the matchup planner shows its opposing teams. */
export const PLANNER_VIEW = {
	/** A card for each team, opened for its sets, plans and matches. */
	Teams: 'teams',
	/** Each team with its plans on show. */
	Plans: 'plans',
	/** The plans by the pair they lead with. */
	Leads: 'leads',
} as const;

export type PlannerView = (typeof PLANNER_VIEW)[keyof typeof PLANNER_VIEW];
