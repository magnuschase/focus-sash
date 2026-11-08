import { findSpecies, pokemonFromSet } from '@focus-sash/calc';
import type { TeamMember } from '@focus-sash/contracts';

/** A member of the user's team on the calculator, or null when Champions does not have it. */
export const teamMemberToPokemon = ({ species, evs, nature, ability, item, moves }: TeamMember) => {
	const name = findSpecies(species.name);
	return name
		? pokemonFromSet(name, {
				// In Champions a paste's EVs are its Stat Points.
				sps: {
					hp: evs?.hp ?? 0,
					at: evs?.atk ?? 0,
					df: evs?.def ?? 0,
					sa: evs?.spa ?? 0,
					sd: evs?.spd ?? 0,
					sp: evs?.spe ?? 0,
				},
				nature: nature ?? '',
				ability: ability ?? '',
				item: item ?? '',
				moves,
			})
		: null;
};
