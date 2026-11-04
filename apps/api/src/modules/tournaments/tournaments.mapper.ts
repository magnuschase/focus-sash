import type { Tournament } from '@focus-sash/contracts';
import type { ITournamentRecord } from './TournamentsRepository.interface';

export const toTournamentResponse = (record: ITournamentRecord): Tournament => ({
	id: record.id,
	source: record.source,
	externalId: record.externalId,
	name: record.name,
	url: record.url,
	formatId: record.formatId,
	startsAt: record.startsAt.toISOString(),
	players: record.players,
	organizer: record.organizer,
	finished: record.finishedAt !== null,
	entry: {
		team: { id: record.teamId, name: record.teamName },
		player: record.player,
		playerName: record.playerName,
		placing: record.placing,
		record: { wins: record.wins, losses: record.losses, ties: record.ties },
		droppedRound: record.droppedRound,
		followed: record.followed,
		syncedAt: record.entrySyncedAt?.toISOString() ?? null,
	},
	matches: record.matches,
});
