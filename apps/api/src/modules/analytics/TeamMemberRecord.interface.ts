export interface ITeamMemberRecord {
	slot: number;
	speciesId: string;
	/** Base species name, e.g. "Urshifu": the in-battle name of a member without a nickname. */
	baseSpecies: string;
	nickname: string | null;
	/** The four moves from the paste. */
	moves: string[];
}
