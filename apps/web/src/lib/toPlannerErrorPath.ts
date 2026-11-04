const PLAN = /^plans\.(\d+)(?:\.(?:leads|back)\.\d+)?$/;
const SLOT = /^opponentTeam\.(\d+)$/;

/**
 * The planner form field an API error detail is about (e.g. `plans.0.back.1` → that plan's
 * Pokémon), or null when it is about the whole team.
 */
export const toPlannerErrorPath = (field: string): string | null => {
	const plan = PLAN.exec(field);
	if (plan) {
		return `plans.${plan[1]}.slots`;
	}
	const slot = SLOT.exec(field);
	return slot ? `opponentTeam.${slot[1]}.mon` : null;
};
