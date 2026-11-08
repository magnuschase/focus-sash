import { findSpecies, pokemonFromSet, toStatPoints } from '@focus-sash/calc';
import type { CalcMember } from './CalcMember.type';

/** A member of a team on the calculator, or null when Champions does not have it. */
export const teamMemberToPokemon = ({ species, evs, nature, ability, item, moves }: CalcMember) => {
	const name = findSpecies(species.name);
	const points = toStatPoints(evs);
	return name
		? pokemonFromSet(name, {
				sps: {
					hp: points.hp,
					at: points.atk,
					df: points.def,
					sa: points.spa,
					sd: points.spd,
					sp: points.spe,
				},
				nature: nature ?? '',
				ability: ability ?? '',
				item: item ?? '',
				moves,
			})
		: null;
};
