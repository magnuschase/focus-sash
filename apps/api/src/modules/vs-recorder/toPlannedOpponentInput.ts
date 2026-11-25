import type { ParsedPaste, SavePlannedOpponent, VsRecorderExport } from '@focus-sash/contracts';
import { toId } from '@focus-sash/integrations';

type OpponentPlan = VsRecorderExport['opponentPlans'][number];

/** The most plans a planned opponent has (as the planner allows). */
const MAX_PLANS = 10;

/**
 * A VS Recorder opponent plan as the planner stores it: the six its paste holds, named by the
 * paste's title (else the first line of its notes), and the compositions that use only the team's
 * Pokémon. Returns how many compositions were left out.
 */
export const toPlannedOpponentInput = (
	plan: OpponentPlan & { pokepaste: string },
	paste: ParsedPaste,
	teamSpecies: string[],
	fallbackName: string
): { input: SavePlannedOpponent; leftOut: number } => {
	const notes = plan.notes?.trim() ?? '';
	const firstLine = notes.split('\n')[0]?.trim() ?? '';
	const name = paste.title?.trim() || (firstLine.length <= 60 ? firstLine : '') || fallbackName;
	const usable = plan.compositions.flatMap((composition) => {
		const leads = [composition.lead1, composition.lead2].map((mon) => toId(mon ?? ''));
		const back = [composition.back1, composition.back2]
			.map((mon) => toId(mon ?? ''))
			.filter(Boolean);
		const picked = [...leads, ...back];
		const fits =
			leads.every(Boolean) &&
			new Set(picked).size === picked.length &&
			picked.every((speciesId) => teamSpecies.includes(speciesId));
		return fits ? [{ leads, back, notes: composition.notes?.trim() ?? '', links: [] }] : [];
	});
	return {
		input: {
			name: name.slice(0, 60),
			notes,
			// VS Recorder has no colours.
			color: null,
			opponentTeam: paste.members
				.slice(0, 6)
				.map(({ species, item, ability, nature, evs, moves }) => ({
					speciesId: species.id,
					item,
					ability,
					nature,
					evs,
					moves,
				})),
			plans: usable.slice(0, MAX_PLANS),
			pasteUrl: plan.pokepaste,
		},
		leftOut: plan.compositions.length - Math.min(usable.length, MAX_PLANS),
	};
};
