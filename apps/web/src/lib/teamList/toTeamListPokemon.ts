import {
	BATTLE_STATS,
	POKEDEX,
	computeMaxHp,
	computeStat,
	findSpecies,
	toStatPoints,
} from '@focus-sash/calc';
import type { CalcMember } from '@/lib/calc/CalcMember.type';
import type { ITeamListPokemon } from './TeamListPokemon.interface';

const SPREAD_STATS = { at: 'atk', df: 'def', sa: 'spa', sd: 'spd', sp: 'spe' } as const;

/**
 * A set's stats out of battle, so before it mega evolves. A set without a nature or Stat Points
 * (e.g. from an open team sheet) has none: guessed ones would make the team list wrong.
 */
const statsOf = ({ species, nature, evs }: CalcMember) => {
	const base = POKEDEX[findSpecies(species.name) ?? '']?.bs;
	if (!base || !nature || !evs) {
		return null;
	}
	const points = toStatPoints(evs);
	return [
		computeMaxHp(base.hp, points.hp),
		...BATTLE_STATS.map((stat) =>
			computeStat(base[stat], points[SPREAD_STATS[stat]], nature, stat)
		),
	];
};

/** A member of a team as the team list has it. */
export const toTeamListPokemon = (member: CalcMember): ITeamListPokemon => ({
	name: member.species.name,
	statAlignment: member.nature ?? '',
	ability: member.ability ?? '',
	item: member.item ?? '',
	moves: member.moves,
	stats: statsOf(member),
});
