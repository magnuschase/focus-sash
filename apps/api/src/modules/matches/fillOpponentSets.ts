import { toId, type IShowteamSet } from '@focus-sash/integrations';
import type { IOpponentMemberRecord } from './MatchesRepository.interface';

/** Dex names for the packed names of an open team sheet. */
export interface ISheetNames {
	/** Item and move names by id. */
	items: Map<string, string>;
	moves: Map<string, string>;
	/** The abilities of each species of the six. */
	abilities: Map<string, string[]>;
	baseOf: (speciesId: string) => string;
}

/** A packed name the dex does not know, spaced out again: "RoughSkin" → "Rough Skin". */
const unpack = (packed: string) => packed.replace(/([a-z0-9])([A-Z])/g, '$1 $2');

/**
 * The opponent's six with what the notes do not say of each set (item, ability, nature, moves)
 * taken from an open team sheet; what the notes say stays. A set belongs to the member of the same
 * species, or else of the same base species (team preview may name a forme differently).
 */
export const fillOpponentSets = (
	members: IOpponentMemberRecord[],
	sheet: IShowteamSet[],
	{ items, moves, abilities, baseOf }: ISheetNames
) => {
	let filled = false;
	const filledMembers = members.map((member) => {
		const set =
			sheet.find((candidate) => toId(candidate.species) === member.speciesId) ??
			sheet.find((candidate) => baseOf(toId(candidate.species)) === baseOf(member.speciesId));
		if (!set) {
			return member;
		}
		const ability = set.ability ? toId(set.ability) : null;
		const next = {
			...member,
			item: member.item ?? (set.item ? (items.get(toId(set.item)) ?? unpack(set.item)) : null),
			ability:
				member.ability ??
				(set.ability
					? ((abilities.get(member.speciesId) ?? []).find((name) => toId(name) === ability) ??
						unpack(set.ability))
					: null),
			nature: member.nature ?? set.nature,
			moves:
				member.moves.length || !set.moves.length
					? member.moves
					: set.moves.map((move) => moves.get(toId(move)) ?? unpack(move)),
		};
		const changed =
			next.item !== member.item ||
			next.ability !== member.ability ||
			next.nature !== member.nature ||
			next.moves !== member.moves;
		filled ||= changed;
		return changed ? next : member;
	});
	return { members: filledMembers, filled };
};
