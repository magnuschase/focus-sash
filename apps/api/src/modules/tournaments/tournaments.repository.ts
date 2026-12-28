import { Inject, Injectable } from '@nestjs/common';
import { and, count, desc, eq, inArray, ne, sql, type SQL } from 'drizzle-orm';
import type { PlayerPlatform, TournamentSource, TournamentsQuery } from '@focus-sash/contracts';
import {
	formats,
	matches,
	playerAliases,
	species,
	teamMembers,
	teams,
	tournamentEntries,
	tournaments,
	type Database,
} from '@focus-sash/db';
import { toId, type ITeamCandidate } from '@focus-sash/integrations';
import { DATABASE } from '../../database/database.tokens';
import type {
	INewTournament,
	INewTournamentEntry,
	ITournamentsRepository,
} from './TournamentsRepository.interface';

@Injectable()
export class TournamentsRepository implements ITournamentsRepository {
	constructor(@Inject(DATABASE) private readonly db: Database) {}

	async findFormatByRegulation(regulation: string) {
		const [format] = await this.db
			.select({ id: formats.id })
			.from(formats)
			.where(and(eq(formats.regulation, regulation), eq(formats.isActive, true)))
			.limit(1);
		return format?.id ?? null;
	}

	async findRegulation(formatId: string) {
		const [format] = await this.db
			.select({ regulation: formats.regulation })
			.from(formats)
			.where(and(eq(formats.id, formatId), eq(formats.isActive, true)))
			.limit(1);
		return format?.regulation ?? null;
	}

	async findPlayerNames(userId: string, platform: PlayerPlatform) {
		const rows = await this.db
			.select({ handle: playerAliases.handle })
			.from(playerAliases)
			.where(and(eq(playerAliases.userId, userId), eq(playerAliases.platform, platform)));
		return rows.map((row) => row.handle);
	}

	async findTournamentFormat(source: TournamentSource, externalId: string) {
		const [tournament] = await this.db
			.select({ formatId: tournaments.formatId })
			.from(tournaments)
			.where(and(eq(tournaments.source, source), eq(tournaments.externalId, externalId)))
			.limit(1);
		return tournament?.formatId ?? null;
	}

	async findTeam(userId: string, teamId: string) {
		const [team] = await this.db
			.select({ id: teams.id, formatId: teams.formatId, archivedAt: teams.archivedAt })
			.from(teams)
			.where(and(eq(teams.userId, userId), eq(teams.id, teamId)))
			.limit(1);
		return team ?? null;
	}

	async findTeamCandidates(userId: string): Promise<ITeamCandidate[]> {
		const rows = await this.db
			.select({
				id: teams.id,
				formatId: teams.formatId,
				isActive: teams.isActive,
				archivedAt: teams.archivedAt,
				updatedAt: teams.updatedAt,
				speciesId: teamMembers.speciesId,
			})
			.from(teams)
			.leftJoin(teamMembers, eq(teamMembers.teamId, teams.id))
			.where(eq(teams.userId, userId));
		const byId = new Map<string, ITeamCandidate>();
		rows.forEach(({ id, formatId, isActive, archivedAt, updatedAt, speciesId }) => {
			const team = byId.get(id) ?? {
				id,
				formatId,
				speciesIds: [],
				isActive,
				archived: archivedAt !== null,
				updatedAt,
			};
			if (speciesId) {
				team.speciesIds.push(speciesId);
			}
			byId.set(id, team);
		});
		return [...byId.values()];
	}

	async findBaseSpecies() {
		const rows = await this.db
			.select({ id: species.id, baseSpecies: species.baseSpecies })
			.from(species);
		return new Map(rows.map((row) => [row.id, toId(row.baseSpecies)]));
	}

	findSpecies(ids: string[]) {
		const unique = [...new Set(ids)];
		if (!unique.length) {
			return Promise.resolve([]);
		}
		return this.db
			.select({ id: species.id, name: species.name, spriteId: species.spriteId })
			.from(species)
			.where(inArray(species.id, unique));
	}

	async saveTournament(tournament: INewTournament) {
		const { source, externalId, ...fields } = tournament;
		const [row] = await this.db
			.insert(tournaments)
			.values({ source, externalId, ...fields })
			.onConflictDoUpdate({
				target: [tournaments.source, tournaments.externalId],
				set: {
					...fields,
					// Until a sync asked its site, only somebody's team file can have said that it is over.
					finishedAt: sql`case when ${tournaments.syncedAt} is null then null else ${tournaments.finishedAt} end`,
				},
			})
			.returning({ id: tournaments.id });
		if (!row) {
			throw new Error('The tournament was not stored');
		}
		return row.id;
	}

	async saveEntry({ follow, ...entry }: INewTournamentEntry) {
		const { userId: _userId, tournamentId: _tournamentId, ...fields } = entry;
		await this.db
			.insert(tournamentEntries)
			.values({ ...entry, followed: follow })
			.onConflictDoUpdate({
				target: [tournamentEntries.userId, tournamentEntries.tournamentId],
				set: { ...fields, followed: sql`${tournamentEntries.followed} or ${follow}` },
			});
	}

	async findOne(userId: string, tournamentId: string) {
		const [record] = await this.select(
			and(eq(tournamentEntries.userId, userId), eq(tournamentEntries.tournamentId, tournamentId))
		).limit(1);
		return record ?? null;
	}

	async findPage(userId: string, { followed, page, pageSize }: TournamentsQuery) {
		const where = and(
			eq(tournamentEntries.userId, userId),
			followed === undefined ? undefined : eq(tournamentEntries.followed, followed)
		);
		const [items, totals] = await Promise.all([
			this.select(where)
				.orderBy(desc(tournaments.startsAt))
				.limit(pageSize)
				.offset((page - 1) * pageSize),
			this.db.select({ total: count() }).from(tournamentEntries).where(where),
		]);
		return { items, total: totals[0]?.total ?? 0 };
	}

	async countFollowed(userId: string, exceptTournamentId?: string) {
		const [row] = await this.db
			.select({ total: count() })
			.from(tournamentEntries)
			.where(
				and(
					eq(tournamentEntries.userId, userId),
					eq(tournamentEntries.followed, true),
					exceptTournamentId ? ne(tournamentEntries.tournamentId, exceptTournamentId) : undefined
				)
			);
		return row?.total ?? 0;
	}

	async setFollowed(userId: string, tournamentId: string, followed: boolean) {
		await this.db
			.update(tournamentEntries)
			.set({ followed })
			.where(
				and(eq(tournamentEntries.userId, userId), eq(tournamentEntries.tournamentId, tournamentId))
			);
	}

	async findImported(userId: string, source: TournamentSource, externalIds: string[]) {
		if (!externalIds.length) {
			return new Map<string, string>();
		}
		const rows = await this.db
			.select({ externalId: tournaments.externalId, id: tournaments.id })
			.from(tournaments)
			.innerJoin(
				tournamentEntries,
				and(
					eq(tournamentEntries.tournamentId, tournaments.id),
					eq(tournamentEntries.userId, userId)
				)
			)
			.where(and(eq(tournaments.source, source), inArray(tournaments.externalId, externalIds)));
		return new Map(rows.map((row) => [row.externalId, row.id]));
	}

	/** Entries with their tournament, team and imported rounds. */
	private select(where: SQL | undefined) {
		const rounds = this.db
			.select({
				tournamentId: matches.tournamentId,
				userId: matches.userId,
				total: count().as('total'),
			})
			.from(matches)
			.where(sql`${matches.tournamentId} is not null`)
			.groupBy(matches.tournamentId, matches.userId)
			.as('rounds');
		return this.db
			.select({
				id: tournaments.id,
				source: tournaments.source,
				externalId: tournaments.externalId,
				name: tournaments.name,
				url: tournaments.url,
				formatId: teams.formatId,
				startsAt: tournaments.startsAt,
				players: tournaments.players,
				organizer: tournaments.organizer,
				finishedAt: tournaments.finishedAt,
				teamId: tournamentEntries.teamId,
				teamName: teams.name,
				player: tournamentEntries.player,
				playerName: tournamentEntries.playerName,
				placing: tournamentEntries.placing,
				wins: tournamentEntries.wins,
				losses: tournamentEntries.losses,
				ties: tournamentEntries.ties,
				droppedRound: tournamentEntries.droppedRound,
				followed: tournamentEntries.followed,
				entrySyncedAt: tournamentEntries.syncedAt,
				matches: sql<number>`coalesce(${rounds.total}, 0)`.mapWith(Number),
			})
			.from(tournamentEntries)
			.innerJoin(tournaments, eq(tournaments.id, tournamentEntries.tournamentId))
			.innerJoin(teams, eq(teams.id, tournamentEntries.teamId))
			.leftJoin(
				rounds,
				and(
					eq(rounds.tournamentId, tournamentEntries.tournamentId),
					eq(rounds.userId, tournamentEntries.userId)
				)
			)
			.where(where)
			.$dynamic();
	}
}
