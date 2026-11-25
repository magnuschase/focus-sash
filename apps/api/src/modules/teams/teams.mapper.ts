import type { Team } from '@focus-sash/contracts';
import { hasPasteChanged } from './teams.rules';
import type { ITeamWithMembers } from './TeamsRepository.interface';

export const toTeamResponse = ({ team, members }: ITeamWithMembers): Team => ({
	id: team.id,
	name: team.name,
	formatId: team.formatId,
	pasteUrl: team.pasteUrl,
	pasteText: team.pasteText,
	pasteChanged: hasPasteChanged(team),
	isActive: team.isActive,
	archivedAt: team.archivedAt?.toISOString() ?? null,
	createdAt: team.createdAt.toISOString(),
	updatedAt: team.updatedAt.toISOString(),
	members: members.map((member) => ({
		slot: member.slot,
		species: {
			id: member.species.id,
			name: member.species.name,
			spriteId: member.species.spriteId,
			types: member.species.types,
			isMega: member.species.isMega,
		},
		nickname: member.nickname,
		item: member.item,
		itemSpriteNum: member.itemSpriteNum,
		ability: member.ability,
		nature: member.nature,
		evs: member.evs ?? null,
		ivs: member.ivs ?? null,
		moves: member.moves,
	})),
});
