import type { TeamsQuery } from '@focus-sash/contracts';
import type { species, teamMembers, teams } from '@focus-sash/db';

export type TeamRecord = typeof teams.$inferSelect;
export type TeamMemberRecord = typeof teamMembers.$inferSelect;
export type SpeciesRecord = typeof species.$inferSelect;
export type NewTeamMember = Omit<typeof teamMembers.$inferInsert, 'teamId'>;
/** A change to the team's paste and its link; a field left out stays as it is. */
export type TeamPasteChange = Partial<
	Pick<TeamRecord, 'pasteUrl' | 'pasteText' | 'linkedPasteText'>
>;
/** A change to a member's set; a field left out stays as it is. */
export type TeamMemberSetChange = Partial<Pick<TeamMemberRecord, 'nature' | 'evs'>>;

export interface ITeamWithMembers {
	team: TeamRecord;
	members: Array<TeamMemberRecord & { species: SpeciesRecord; itemSpriteNum: number | null }>;
}

export interface INewTeam {
	userId: string;
	formatId: string;
	name: string;
	pasteUrl: string | null;
	pasteText: string;
	/** The paste at `pasteUrl`; null without a link. */
	linkedPasteText: string | null;
	isActive: boolean;
}

export interface ITeamsRepository {
	findPage(
		userId: string,
		query: TeamsQuery
	): Promise<{ items: ITeamWithMembers[]; total: number }>;
	findById(userId: string, teamId: string): Promise<ITeamWithMembers | null>;
	hasActiveTeam(userId: string): Promise<boolean>;
	isFormatAvailable(formatId: string): Promise<boolean>;
	findSpeciesByIds(ids: string[]): Promise<SpeciesRecord[]>;
	countSpecies(): Promise<number>;
	create(team: INewTeam, members: NewTeamMember[]): Promise<string>;
	update(
		userId: string,
		teamId: string,
		patch: { name?: string; formatId?: string }
	): Promise<boolean>;
	/** Changes a member's set and, unless null, the team's paste with it (one transaction). */
	updateMember(
		teamId: string,
		slot: number,
		change: TeamMemberSetChange,
		pasteText: string | null
	): Promise<void>;
	/** Changes the team's paste or its link, keeping its six. */
	setPaste(teamId: string, change: TeamPasteChange): Promise<void>;
	/** Swaps the team's six for those of another paste (one transaction). */
	replaceMembers(teamId: string, members: NewTeamMember[], change: TeamPasteChange): Promise<void>;
	/** Makes `teamId` the only active team of the user (one transaction). */
	activate(userId: string, teamId: string): Promise<void>;
	setArchivedAt(userId: string, teamId: string, archivedAt: Date | null): Promise<void>;
	/** How many matches are filed under the team. */
	countMatches(teamId: string): Promise<number>;
	/** Deletes the team with every match filed under it, in one transaction. */
	delete(userId: string, teamId: string): Promise<boolean>;
}
