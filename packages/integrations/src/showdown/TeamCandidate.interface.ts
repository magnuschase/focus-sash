/** One of the user's teams, as team preview matching needs it. */
export interface ITeamCandidate {
	id: string;
	formatId: string;
	/** Species ids of its members, e.g. ["urshifurapidstrike", "charizard"]. */
	speciesIds: string[];
	isActive: boolean;
	archived: boolean;
	updatedAt: Date;
}
