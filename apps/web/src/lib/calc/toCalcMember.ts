import type { StatSpreadValues } from '@focus-sash/contracts';
import type { CalcMember } from './CalcMember.type';

/** A Pokémon of an opposing team, from a note or the planner; a form leaves unknowns empty. */
interface IOpponentSet {
	mon: { speciesId: string; name: string; spriteId: string | null };
	item: string | null;
	ability: string | null;
	nature: string | null;
	evs?: StatSpreadValues | null | undefined;
	moves: string[];
}

/** A Pokémon of an opposing team on the calculator. */
export const toCalcMember = ({
	mon,
	item,
	ability,
	nature,
	evs,
	moves,
}: IOpponentSet): CalcMember => ({
	species: { name: mon.name, spriteId: mon.spriteId ?? mon.speciesId },
	evs: evs ?? null,
	item: item || null,
	ability: ability || null,
	nature: nature || null,
	moves: moves.filter(Boolean),
});
