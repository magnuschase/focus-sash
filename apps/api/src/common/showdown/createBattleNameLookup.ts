import { toId } from '@focus-sash/integrations';

export interface IBattleNamedMember {
	nickname: string | null;
	/** e.g. "Urshifu" for Urshifu-Rapid-Strike. */
	baseSpecies: string;
}

/**
 * Finds the team member a replay logs under a battle name. Showdown names a Pokémon by its
 * nickname, or else by its base species ("Urshifu" for Urshifu-Rapid-Strike); the full species
 * name is tried last.
 */
export const createBattleNameLookup = <T extends IBattleNamedMember>(
	members: T[],
	speciesName: (member: T) => string
) => {
	const byBattleName = new Map(
		members.map((member) => [toId(member.nickname ?? member.baseSpecies), member])
	);
	const bySpecies = new Map(members.map((member) => [toId(speciesName(member)), member]));
	return (battleName: string): T | undefined =>
		byBattleName.get(toId(battleName)) ?? bySpecies.get(toId(battleName));
};
