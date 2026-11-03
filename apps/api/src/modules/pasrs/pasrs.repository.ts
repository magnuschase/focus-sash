import { Inject, Injectable } from '@nestjs/common';
import { and, asc, eq, inArray } from 'drizzle-orm';
import {
	games,
	matches,
	playerAliases,
	replays,
	species,
	teams,
	type Database,
} from '@focus-sash/db';
import { DATABASE } from '../../database/database.tokens';
import type { IPasrsRepository } from './PasrsRepository.interface';

@Injectable()
export class PasrsRepository implements IPasrsRepository {
	constructor(@Inject(DATABASE) private readonly db: Database) {}

	async findTeam(userId: string, teamId: string) {
		const [team] = await this.db
			.select({ pasteText: teams.pasteText })
			.from(teams)
			.where(and(eq(teams.userId, userId), eq(teams.id, teamId)))
			.limit(1);
		return team ?? null;
	}

	findReplayGames(userId: string, teamId: string) {
		return this.db
			.select({ raw: replays.raw, opponentName: matches.opponentName })
			.from(games)
			.innerJoin(matches, eq(games.matchId, matches.id))
			.innerJoin(replays, eq(games.replayId, replays.id))
			.where(and(eq(games.userId, userId), eq(matches.teamId, teamId)))
			.orderBy(asc(replays.uploadedAt), asc(games.gameNumber));
	}

	async findShowdownNames(userId: string) {
		const rows = await this.db
			.select({ handle: playerAliases.handle })
			.from(playerAliases)
			.where(and(eq(playerAliases.userId, userId), eq(playerAliases.platform, 'SHOWDOWN')));
		return rows.map((row) => row.handle);
	}

	findSpecies(ids: string[]) {
		if (!ids.length) {
			return Promise.resolve([]);
		}
		return this.db
			.select({
				id: species.id,
				name: species.name,
				baseSpecies: species.baseSpecies,
				spriteId: species.spriteId,
			})
			.from(species)
			.where(inArray(species.id, [...new Set(ids)]));
	}
}
