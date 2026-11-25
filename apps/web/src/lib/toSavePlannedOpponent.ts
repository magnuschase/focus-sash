import type { SavePlannedOpponent } from '@focus-sash/contracts';
import type { PlannedOpponentFormValues } from '@/lib/schemas/planner/plannedOpponentForm.schema';
import { toOpponentTeamInput } from '@/lib/toOpponentTeamInput';

/** What the API takes from the planner form: the filled slots, and each plan's leads and back. */
export const toSavePlannedOpponent = (values: PlannedOpponentFormValues): SavePlannedOpponent => ({
	name: values.name.trim(),
	notes: values.notes,
	color: values.color,
	opponentTeam: toOpponentTeamInput(values.opponentTeam),
	plans: values.plans.map(({ slots, notes, links }) => ({
		leads: slots.slice(0, 2),
		back: slots.slice(2).filter(Boolean),
		notes,
		links,
	})),
	pasteUrl: values.pasteUrl,
});
