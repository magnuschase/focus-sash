import type {
	PaletteColor,
	PlannedMatch,
	PlannedOpponent,
	StatsMon,
	WinRecord,
} from '@focus-sash/contracts';
import type { IPlannedOpponentRecord } from './PlannerRepository.interface';

/** What a planned opponent's response needs besides its record. */
export interface IPlannedOpponentLookups {
	mon: (speciesId: string) => StatsMon;
	archetypes: Array<{ id: string; name: string; color: PaletteColor | null }>;
	games: { confirmed: WinRecord; possible: WinRecord };
	matches: PlannedMatch[];
}

export const toPlannedOpponentResponse = (
	record: IPlannedOpponentRecord,
	{ mon, archetypes, games, matches }: IPlannedOpponentLookups
): PlannedOpponent => ({
	id: record.id,
	teamId: record.teamId,
	name: record.name,
	notes: record.notes,
	color: record.color,
	source: record.source,
	sourceMatchId: record.sourceMatchId,
	pasteUrl: record.pasteUrl,
	position: record.position,
	version: record.version,
	opponentTeam: record.members.map(({ speciesId, ...set }) => ({ mon: mon(speciesId), ...set })),
	plans: record.plans.map((plan) => ({
		id: plan.id,
		leads: [plan.leadA, plan.leadB].map(mon),
		back: [plan.backA, plan.backB].filter((speciesId) => speciesId !== null).map(mon),
		notes: plan.notes,
	})),
	archetypes,
	games,
	matches,
	updatedAt: record.updatedAt.toISOString(),
});
