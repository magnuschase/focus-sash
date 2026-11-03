import { Inject, Injectable } from '@nestjs/common';
import type {
	GamesQuery,
	MatchPage,
	MatchesQuery,
	PlayedGamePage,
	TeamGamesFilter,
} from '@focus-sash/contracts';
import { NotFoundError } from '../../common/errors/NotFoundError';
import { toMatchResponse, toPlayedGameResponse, type IMatchesLookups } from './matches.mapper';
import { MATCHES_REPOSITORY } from './matches.tokens';
import type { IGameRecord, IMatchesRepository, IPickRecord } from './MatchesRepository.interface';

@Injectable()
export class MatchesService {
	constructor(@Inject(MATCHES_REPOSITORY) private readonly matchesRepository: IMatchesRepository) {}

	/** The team's matches from every source, newest first, with their games and picks. */
	async list(userId: string, query: MatchesQuery): Promise<MatchPage> {
		await this.assertOwnTeam(userId, query);
		const { items, total } = await this.matchesRepository.findMatchPage(userId, query);
		const matchGames = await this.matchesRepository.findGamesOfMatches(items.map((m) => m.id));
		const lookups = await this.lookups(
			userId,
			matchGames,
			items.map((m) => m.id)
		);
		return {
			items: items.map((match) =>
				toMatchResponse(
					match,
					matchGames.filter((game) => game.matchId === match.id),
					lookups
				)
			),
			page: query.page,
			pageSize: query.pageSize,
			total,
		};
	}

	/** The team's games from every source, newest first. */
	async listGames(userId: string, query: GamesQuery): Promise<PlayedGamePage> {
		await this.assertOwnTeam(userId, query);
		const { items, total } = await this.matchesRepository.findGamePage(userId, query);
		const lookups = await this.lookups(userId, items, [...new Set(items.map((g) => g.matchId))]);
		return {
			items: items.map((game) => toPlayedGameResponse(game, lookups)),
			page: query.page,
			pageSize: query.pageSize,
			total,
		};
	}

	private async assertOwnTeam(userId: string, { teamId }: TeamGamesFilter) {
		if (!(await this.matchesRepository.isOwnTeam(userId, teamId))) {
			throw new NotFoundError('Team not found', 'TEAM_NOT_FOUND');
		}
	}

	/** Picks, opponent sixes and species names for the games and matches shown. */
	private async lookups(
		userId: string,
		shownGames: IGameRecord[],
		matchIds: string[]
	): Promise<IMatchesLookups> {
		const [picks, sixes, showdownNames] = await Promise.all([
			this.matchesRepository.findPicks(shownGames.map((game) => game.id)),
			this.matchesRepository.findOpponentSixes(matchIds),
			this.matchesRepository.findShowdownNames(userId),
		]);
		const speciesRecords = await this.matchesRepository.findSpecies([
			...picks.map((pick) => pick.speciesId),
			...[...sixes.values()].flat(),
		]);
		const byId = new Map(speciesRecords.map((record) => [record.id, record]));
		const picksByGame = new Map<string, { self: IPickRecord[]; opponent: IPickRecord[] }>();
		picks.forEach((pick) => {
			const entry = picksByGame.get(pick.gameId) ?? { self: [], opponent: [] };
			(pick.side === 'SELF' ? entry.self : entry.opponent).push(pick);
			picksByGame.set(pick.gameId, entry);
		});
		return {
			mon: (speciesId) => ({
				speciesId,
				name: byId.get(speciesId)?.name ?? speciesId,
				spriteId: byId.get(speciesId)?.spriteId ?? null,
			}),
			picksOf: (gameId) => picksByGame.get(gameId) ?? { self: [], opponent: [] },
			sixOf: (matchId) => sixes.get(matchId) ?? [],
			showdownNames,
		};
	}
}
