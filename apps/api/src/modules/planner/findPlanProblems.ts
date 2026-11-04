import {
	VALIDATION_LOCATION,
	type ApiErrorDetail,
	type SavePlannedOpponent,
} from '@focus-sash/contracts';

export interface IPlanContext {
	/** Species ids of the team's six. */
	teamSpecies: string[];
	/** Base species of a species id, so a form counts as its Pokémon. */
	baseOf: (speciesId: string) => string;
	/** Names for the messages. */
	nameOf: (speciesId: string) => string;
}

/**
 * Business rule 8: a planned opponent's six has no Pokémon twice (a form counts as its Pokémon, by
 * the species clause), and each of its plans brings Pokémon of the team's six, none of them twice.
 * Returns one detail per problem.
 */
export const findPlanProblems = (
	{ opponentTeam, plans }: Pick<SavePlannedOpponent, 'opponentTeam' | 'plans'>,
	{ teamSpecies, baseOf, nameOf }: IPlanContext
): ApiErrorDetail[] => {
	const problems: ApiErrorDetail[] = [];
	const problem = (field: string, message: string) =>
		problems.push({ location: VALIDATION_LOCATION.Body, field, message });

	const six = opponentTeam.map((member) => baseOf(member.speciesId));
	six.forEach((base, slot) => {
		if (six.indexOf(base) !== slot) {
			problem(
				`opponentTeam.${slot}`,
				`${nameOf(opponentTeam[slot]?.speciesId ?? base)} is in the opponent team twice`
			);
		}
	});

	const team = new Set(teamSpecies.map(baseOf));
	plans.forEach((plan, index) => {
		const seen = new Set<string>();
		[
			{ field: 'leads', picks: plan.leads },
			{ field: 'back', picks: plan.back },
		].forEach(({ field, picks }) =>
			picks.forEach((speciesId, order) => {
				const at = `plans.${index}.${field}.${order}`;
				const base = baseOf(speciesId);
				if (seen.has(base)) {
					problem(at, `${nameOf(speciesId)} is in the plan twice`);
				}
				seen.add(base);
				if (!team.has(base)) {
					problem(at, `${nameOf(speciesId)} is not on your team`);
				}
			})
		);
	});
	return problems;
};
