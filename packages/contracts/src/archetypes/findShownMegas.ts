import type { IMegaDex } from './MegaDex.interface';

/**
 * The Mega forms an opponent team showed: a Pokémon of its six already in a Mega form, a Pokémon
 * holding its own Mega Stone on the team sheet, or a Pokémon that mega evolved in a game. A game
 * only says that it mega evolved, so without its stone it counts as each of its Mega forms (e.g.
 * Charizard X and Y).
 */
export const findShownMegas = (
	{
		members,
		megaEvolved,
	}: {
		members: Array<{ speciesId: string; item: string | null }>;
		/** The species that mega evolved in the match's games. */
		megaEvolved: string[];
	},
	{ baseOf, isMega, megaOfStone, megasOfBase }: IMegaDex
): string[] => {
	const megas = new Set(members.map((member) => member.speciesId).filter(isMega));
	members.forEach(({ speciesId, item }) => {
		const mega = item ? megaOfStone(item) : undefined;
		if (mega && baseOf(mega) === baseOf(speciesId)) {
			megas.add(mega);
		}
	});
	megaEvolved.forEach((speciesId) => {
		const base = baseOf(speciesId);
		if (![...megas].some((mega) => baseOf(mega) === base)) {
			megasOfBase(base).forEach((mega) => megas.add(mega));
		}
	});
	return [...megas];
};
