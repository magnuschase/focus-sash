import { VALIDATION_LOCATION, type ApiErrorDetail, type MatchNotes } from '@focus-sash/contracts';

export interface IPickContext {
	/** Species ids of the team's six. */
	teamSpecies: string[];
	/** Base species of a species id, so a form or a mega counts as its Pokémon. */
	baseOf: (speciesId: string) => string;
	/** Names for the messages. */
	nameOf: (speciesId: string) => string;
}

const LEADS = 2;

/**
 * Business rule 1: each side's picks in a game are two leads and at most two in the back (or none
 * when not noted), no Pokémon twice, the user's from their team's six and the opponent's from the
 * opponent's six when it is noted; at most one mega evolution per side (Regulation M-C), and a mega
 * turn only with a mega evolution. Returns one detail per problem.
 */
export const findPickProblems = (
	notes: Pick<MatchNotes, 'games' | 'opponentTeam'>,
	{ teamSpecies, baseOf, nameOf }: IPickContext
): ApiErrorDetail[] => {
	const problems: ApiErrorDetail[] = [];
	const problem = (field: string, message: string) =>
		problems.push({ location: VALIDATION_LOCATION.Body, field, message });
	const team = new Set(teamSpecies.map(baseOf));
	const six = notes.opponentTeam.map((member) => baseOf(member.speciesId));
	six.forEach((base, slot) => {
		if (six.indexOf(base) !== slot) {
			problem(`opponentTeam.${slot}`, `${nameOf(base)} is in their six twice`);
		}
	});

	notes.games.forEach((game, gameIndex) => {
		const sides = [
			{ field: 'picks', picks: game.picks, allowed: team, whose: 'on your team' },
			{
				field: 'opponentPicks',
				picks: game.opponentPicks,
				allowed: six.length ? new Set(six) : null,
				whose: 'in their six',
			},
		];
		sides.forEach(({ field, picks, allowed, whose }) => {
			const at = `games.${gameIndex}.${field}`;
			if (picks.length > 0 && picks.length < LEADS) {
				problem(at, 'Note both leads');
			}
			const seen = new Set<string>();
			picks.forEach((pick, order) => {
				const base = baseOf(pick.speciesId);
				if (seen.has(base)) {
					problem(`${at}.${order}`, `${nameOf(pick.speciesId)} is picked twice`);
				}
				seen.add(base);
				if (allowed && !allowed.has(base)) {
					problem(`${at}.${order}`, `${nameOf(pick.speciesId)} is not ${whose}`);
				}
				if (pick.megaTurn !== null && !pick.megaEvolved) {
					problem(`${at}.${order}`, 'A mega turn needs a mega evolution');
				}
			});
			if (picks.filter((pick) => pick.megaEvolved).length > 1) {
				problem(at, 'Only one Pokémon per side can mega evolve in a game');
			}
		});
	});
	return problems;
};
