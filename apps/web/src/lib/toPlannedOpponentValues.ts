import type { PlannedOpponent } from '@focus-sash/contracts';
import type { PlannedOpponentFormValues } from '@/lib/schemas/planner/plannedOpponentForm.schema';
import { toOpponentTeamValues } from '@/lib/toOpponentTeamValues';

/** The planner form for an opposing team: empty for a new one, or the team's notes and plans. */
export const toPlannedOpponentValues = (
	planned: PlannedOpponent | null
): PlannedOpponentFormValues => ({
	name: planned?.name ?? '',
	notes: planned?.notes ?? '',
	color: planned?.color ?? null,
	opponentTeam: toOpponentTeamValues(planned?.opponentTeam),
	plans: (planned?.plans ?? []).map((plan) => ({
		slots: [
			plan.leads[0]?.speciesId ?? '',
			plan.leads[1]?.speciesId ?? '',
			plan.back[0]?.speciesId ?? '',
			plan.back[1]?.speciesId ?? '',
		],
		notes: plan.notes,
		links: plan.links.map(({ url, note }) => ({ url, note })),
	})),
	pasteUrl: planned?.pasteUrl ?? null,
});
