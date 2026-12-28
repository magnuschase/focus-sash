import { Inject, Injectable } from '@nestjs/common';
import { TOURNAMENT_SOURCE } from '@focus-sash/contracts';
import { and, asc, eq, inArray, isNotNull, isNull, or } from 'drizzle-orm';
import {
	archetypeAppliesTo,
	archetypes,
	findArchetypeFormats,
	findArchetypeGroups,
	findArchetypesNamed,
	findOrCreateTags,
	formats,
	gamePicks,
	games,
	matchArchetypes,
	matches,
	matchupPlanLinks,
	matchupPlans,
	opponentTeamMembers,
	plannedOpponentArchetypes,
	plannedOpponentMembers,
	plannedOpponents,
	playerAliases,
	replays,
	teams,
	tournamentEntries,
	tournaments,
	type Database,
} from '@focus-sash/db';
import { pokedataTournamentUrl } from '@focus-sash/integrations';
import { DATABASE } from '../../database/database.tokens';
import type {
	IFileMatchRecord,
	IFileTournamentRecord,
	IFilePickRecord,
	IFilePlannedRecord,
	IFileSetRecord,
	ITeamFilesRepository,
} from './TeamFilesRepository.interface';

/** Groups rows by a key, keeping their order. */
const groupBy = <TRow, TValue>(
	rows: TRow[],
	keyOf: (row: TRow) => string,
	valueOf: (row: TRow) => TValue
) => {
	const groups = new Map<string, TValue[]>();
	rows.forEach((row) => groups.set(keyOf(row), [...(groups.get(keyOf(row)) ?? []), valueOf(row)]));
	return groups;
};

const toSet = ({
	speciesId,
	item,
	ability,
	nature,
	evs,
	moves,
}: IFileSetRecord): IFileSetRecord => ({
	speciesId,
	item,
	ability,
	nature,
	evs,
	moves,
});

@Injectable()
export class TeamFilesRepository implements ITeamFilesRepository {
	constructor(@Inject(DATABASE) private readonly db: Database) {}

	async findTeam(userId: string, teamId: string) {
		const [row] = await this.db
			.select({
				id: teams.id,
				name: teams.name,
				formatId: teams.formatId,
				pasteUrl: teams.pasteUrl,
				pasteText: teams.pasteText,
				archivedAt: teams.archivedAt,
			})
			.from(teams)
			.where(and(eq(teams.userId, userId), eq(teams.id, teamId)))
			.limit(1);
		return row ?? null;
	}

	findAliases(userId: string) {
		return this.db
			.select({ platform: playerAliases.platform, handle: playerAliases.handle })
			.from(playerAliases)
			.where(eq(playerAliases.userId, userId))
			.orderBy(asc(playerAliases.createdAt));
	}

	async findOwnArchetypes(userId: string, formatId: string) {
		const rows = await this.db
			.select({
				id: archetypes.id,
				name: archetypes.name,
				description: archetypes.description,
				color: archetypes.color,
				tagThreshold: archetypes.tagThreshold,
			})
			.from(archetypes)
			.where(and(eq(archetypes.userId, userId), archetypeAppliesTo(formatId)))
			.orderBy(asc(archetypes.name));
		const ids = rows.map((row) => row.id);
		const [restrictions, groups] = await Promise.all([
			findArchetypeFormats(this.db, ids),
			findArchetypeGroups(this.db, ids),
		]);
		return rows.map(({ id, ...archetype }) => ({
			...archetype,
			formatIds: restrictions.get(id) ?? [],
			groups: groups.get(id) ?? [],
		}));
	}

	async findMatches(userId: string, teamId: string): Promise<IFileMatchRecord[]> {
		const matchRows = await this.db
			.select({
				id: matches.id,
				source: matches.source,
				opponentName: matches.opponentName,
				roundLabel: matches.roundLabel,
				bestOf: matches.bestOf,
				playedAt: matches.playedAt,
				notes: matches.notes,
				filedByUser: matches.filedByUser,
				externalId: tournaments.externalId,
				roundKey: matches.tournamentRoundKey,
				sourceState: matches.sourceState,
			})
			.from(matches)
			.leftJoin(tournaments, eq(tournaments.id, matches.tournamentId))
			.where(and(eq(matches.userId, userId), eq(matches.teamId, teamId)))
			.orderBy(asc(matches.playedAt), asc(matches.id));
		const matchIds = matchRows.map((row) => row.id);
		if (!matchIds.length) {
			return [];
		}
		const memberRows = await this.db
			.select({
				matchId: opponentTeamMembers.matchId,
				speciesId: opponentTeamMembers.speciesId,
				item: opponentTeamMembers.item,
				ability: opponentTeamMembers.ability,
				nature: opponentTeamMembers.nature,
				evs: opponentTeamMembers.evs,
				moves: opponentTeamMembers.moves,
			})
			.from(opponentTeamMembers)
			.where(inArray(opponentTeamMembers.matchId, matchIds))
			.orderBy(asc(opponentTeamMembers.slot));
		const gameRows = await this.db
			.select({
				id: games.id,
				matchId: games.matchId,
				gameNumber: games.gameNumber,
				result: games.result,
				playedAt: games.playedAt,
				notes: games.notes,
				videoUrl: games.videoUrl,
				reviewedAt: games.reviewedAt,
				replayId: replays.id,
				replayPassword: replays.password,
			})
			.from(games)
			.leftJoin(replays, eq(replays.id, games.replayId))
			.where(inArray(games.matchId, matchIds))
			.orderBy(asc(games.gameNumber));
		const pickRows = gameRows.length
			? await this.db
					.select({
						gameId: gamePicks.gameId,
						side: gamePicks.side,
						speciesId: gamePicks.speciesId,
						megaEvolved: gamePicks.megaEvolved,
						megaTurn: gamePicks.megaTurn,
					})
					.from(gamePicks)
					.where(
						inArray(
							gamePicks.gameId,
							gameRows.map((game) => game.id)
						)
					)
					.orderBy(asc(gamePicks.pickOrder))
			: [];
		const tagRows = await this.db
			.select({
				matchId: matchArchetypes.matchId,
				name: archetypes.name,
				hidden: matchArchetypes.hidden,
			})
			.from(matchArchetypes)
			.innerJoin(archetypes, eq(archetypes.id, matchArchetypes.archetypeId))
			.where(
				and(inArray(matchArchetypes.matchId, matchIds), eq(matchArchetypes.assignedBy, 'USER'))
			)
			.orderBy(asc(archetypes.name));

		const sets = groupBy(memberRows, (row) => row.matchId, toSet);
		const picks = groupBy(
			pickRows,
			(row) => `${row.gameId}:${row.side}`,
			({ speciesId, megaEvolved, megaTurn }): IFilePickRecord => ({
				speciesId,
				megaEvolved,
				megaTurn,
			})
		);
		const gamesOf = groupBy(
			gameRows,
			(row) => row.matchId,
			(game) => ({
				gameNumber: game.gameNumber,
				result: game.result,
				playedAt: game.playedAt,
				notes: game.notes,
				videoUrl: game.videoUrl,
				reviewedAt: game.reviewedAt,
				replay: game.replayId ? { id: game.replayId, password: game.replayPassword } : null,
				picks: picks.get(`${game.id}:SELF`) ?? [],
				opponentPicks: picks.get(`${game.id}:OPPONENT`) ?? [],
			})
		);
		const tags = groupBy(
			tagRows,
			(row) => row.matchId,
			({ name, hidden }) => ({ name, hidden })
		);
		return matchRows.map(({ externalId, roundKey, ...match }) => ({
			...match,
			opponentTeam: sets.get(match.id) ?? [],
			games: gamesOf.get(match.id) ?? [],
			tags: tags.get(match.id) ?? [],
			tournament: externalId && roundKey ? { externalId, roundKey } : null,
		}));
	}

	async findTournaments(userId: string, teamId: string) {
		const ofMatches = this.db
			.selectDistinct({ id: matches.tournamentId })
			.from(matches)
			.where(
				and(eq(matches.userId, userId), eq(matches.teamId, teamId), isNotNull(matches.tournamentId))
			);
		const rows = await this.db
			.select({
				source: tournaments.source,
				externalId: tournaments.externalId,
				name: tournaments.name,
				startsAt: tournaments.startsAt,
				players: tournaments.players,
				organizer: tournaments.organizer,
				phases: tournaments.phases,
				finishedAt: tournaments.finishedAt,
				player: tournamentEntries.player,
				playerName: tournamentEntries.playerName,
				placing: tournamentEntries.placing,
				wins: tournamentEntries.wins,
				losses: tournamentEntries.losses,
				ties: tournamentEntries.ties,
				droppedRound: tournamentEntries.droppedRound,
				entryTeamId: tournamentEntries.teamId,
			})
			.from(tournaments)
			.leftJoin(
				tournamentEntries,
				and(
					eq(tournamentEntries.tournamentId, tournaments.id),
					eq(tournamentEntries.userId, userId)
				)
			)
			.where(
				or(
					inArray(tournaments.id, ofMatches),
					and(eq(tournamentEntries.userId, userId), eq(tournamentEntries.teamId, teamId))
				)
			)
			.orderBy(asc(tournaments.startsAt));
		return rows.map(
			({
				player,
				playerName,
				placing,
				wins,
				losses,
				ties,
				droppedRound,
				entryTeamId,
				...tournament
			}) => ({
				...tournament,
				entry:
					player !== null && playerName !== null && entryTeamId === teamId
						? {
								player,
								playerName,
								placing,
								wins: wins ?? 0,
								losses: losses ?? 0,
								ties: ties ?? 0,
								droppedRound,
							}
						: null,
			})
		);
	}

	async findPlannedOpponents(teamId: string): Promise<IFilePlannedRecord[]> {
		const rows = await this.db
			.select({
				id: plannedOpponents.id,
				name: plannedOpponents.name,
				notes: plannedOpponents.notes,
				color: plannedOpponents.color,
				source: plannedOpponents.source,
				pasteUrl: plannedOpponents.pasteUrl,
				sourceMatchId: plannedOpponents.sourceMatchId,
			})
			.from(plannedOpponents)
			.where(eq(plannedOpponents.teamId, teamId))
			.orderBy(asc(plannedOpponents.position), asc(plannedOpponents.createdAt));
		const ids = rows.map((row) => row.id);
		if (!ids.length) {
			return [];
		}
		const memberRows = await this.db
			.select({
				plannedOpponentId: plannedOpponentMembers.plannedOpponentId,
				speciesId: plannedOpponentMembers.speciesId,
				item: plannedOpponentMembers.item,
				ability: plannedOpponentMembers.ability,
				nature: plannedOpponentMembers.nature,
				evs: plannedOpponentMembers.evs,
				moves: plannedOpponentMembers.moves,
			})
			.from(plannedOpponentMembers)
			.where(inArray(plannedOpponentMembers.plannedOpponentId, ids))
			.orderBy(asc(plannedOpponentMembers.slot));
		const planRows = await this.db
			.select({
				id: matchupPlans.id,
				plannedOpponentId: matchupPlans.plannedOpponentId,
				leadA: matchupPlans.leadA,
				leadB: matchupPlans.leadB,
				backA: matchupPlans.backA,
				backB: matchupPlans.backB,
				notes: matchupPlans.notes,
			})
			.from(matchupPlans)
			.where(and(inArray(matchupPlans.plannedOpponentId, ids), isNotNull(matchupPlans.leadA)))
			.orderBy(asc(matchupPlans.position));
		const linkRows = await this.db
			.select({
				planId: matchupPlanLinks.planId,
				url: matchupPlanLinks.url,
				note: matchupPlanLinks.note,
			})
			.from(matchupPlanLinks)
			.innerJoin(matchupPlans, eq(matchupPlans.id, matchupPlanLinks.planId))
			.where(inArray(matchupPlans.plannedOpponentId, ids))
			.orderBy(asc(matchupPlanLinks.position));
		const links = groupBy(
			linkRows,
			(row) => row.planId,
			({ url, note }) => ({ url, note })
		);
		const tagRows = await this.db
			.select({
				plannedOpponentId: plannedOpponentArchetypes.plannedOpponentId,
				name: archetypes.name,
				hidden: plannedOpponentArchetypes.hidden,
			})
			.from(plannedOpponentArchetypes)
			.innerJoin(archetypes, eq(archetypes.id, plannedOpponentArchetypes.archetypeId))
			.where(inArray(plannedOpponentArchetypes.plannedOpponentId, ids))
			.orderBy(asc(archetypes.name));
		const sets = groupBy(memberRows, (row) => row.plannedOpponentId, toSet);
		const tags = groupBy(
			tagRows,
			(row) => row.plannedOpponentId,
			({ name, hidden }) => ({ name, hidden })
		);
		const plans = groupBy(
			planRows,
			(row) => row.plannedOpponentId,
			(plan) => ({
				leads: [plan.leadA, plan.leadB],
				back: [plan.backA, plan.backB].filter((speciesId) => speciesId !== null),
				notes: plan.notes,
				links: links.get(plan.id) ?? [],
			})
		);
		return rows.map(({ id, ...planned }) => ({
			...planned,
			opponentTeam: sets.get(id) ?? [],
			plans: plans.get(id) ?? [],
			tags: tags.get(id) ?? [],
		}));
	}

	async findArchetypeNames(userId: string, formatId: string) {
		const rows = await this.db
			.select({ name: archetypes.name })
			.from(archetypes)
			.where(
				and(
					archetypeAppliesTo(formatId),
					or(isNull(archetypes.userId), eq(archetypes.userId, userId))
				)
			);
		return new Set(rows.map((row) => row.name.toLowerCase()));
	}

	async findOwnArchetypeFormats(userId: string, names: string[]) {
		const named = await findArchetypesNamed(this.db, userId, names);
		return new Map(
			[...named].map(([name, found]) => [name, found.map((archetype) => archetype.formatIds)])
		);
	}

	async findKnownFormats(formatIds: string[]) {
		if (!formatIds.length) {
			return new Set<string>();
		}
		const rows = await this.db
			.select({ id: formats.id })
			.from(formats)
			.where(inArray(formats.id, formatIds));
		return new Set(rows.map((row) => row.id));
	}

	async tagPlannedOpponent(
		{ id, userId, formatId }: { id: string; userId: string; formatId: string },
		tags: Array<{ name: string; hidden: boolean }>
	) {
		await this.db.transaction(async (tx) => {
			for (const hidden of [false, true]) {
				// eslint-disable-next-line no-await-in-loop -- the shown tags, then those taken off
				const archetypeIds = await findOrCreateTags(
					tx,
					{ userId, formatId },
					tags.filter((tag) => tag.hidden === hidden).map((tag) => tag.name)
				);
				if (archetypeIds.length) {
					// eslint-disable-next-line no-await-in-loop -- inside the one transaction
					await tx
						.insert(plannedOpponentArchetypes)
						.values(
							archetypeIds.map((archetypeId) => ({ plannedOpponentId: id, archetypeId, hidden }))
						)
						.onConflictDoNothing();
				}
			}
		});
	}

	async findPlannedNames(teamId: string) {
		const rows = await this.db
			.select({ name: plannedOpponents.name })
			.from(plannedOpponents)
			.where(eq(plannedOpponents.teamId, teamId));
		return new Set(rows.map((row) => row.name.toLowerCase()));
	}

	async setTeamPasteUrl(teamId: string, pasteUrl: string) {
		// A team file does not say whether its paste changed since it was linked: taken as not.
		await this.db
			.update(teams)
			.set({ pasteUrl, linkedPasteText: teams.pasteText })
			.where(eq(teams.id, teamId));
	}

	async saveTournament({
		source,
		externalId,
		name,
		formatId,
		startsAt,
		players,
		organizer,
		phases,
		finishedAt,
	}: Omit<IFileTournamentRecord, 'entry'> & { formatId: string }) {
		await this.db
			.insert(tournaments)
			.values({
				source,
				externalId,
				name,
				formatId,
				startsAt,
				players,
				organizer,
				url:
					source === TOURNAMENT_SOURCE.Pokedata
						? pokedataTournamentUrl(externalId)
						: `https://play.limitlesstcg.com/tournament/${externalId}`,
				phases,
				finishedAt,
			})
			.onConflictDoNothing();
		const [row] = await this.db
			.select({ id: tournaments.id })
			.from(tournaments)
			.where(and(eq(tournaments.source, source), eq(tournaments.externalId, externalId)));
		if (!row) {
			throw new Error('The tournament was not stored');
		}
		return row.id;
	}

	async saveEntry(
		userId: string,
		tournamentId: string,
		teamId: string,
		entry: NonNullable<IFileTournamentRecord['entry']>
	) {
		await this.db
			.insert(tournamentEntries)
			.values({ userId, tournamentId, teamId, ...entry, followed: false })
			.onConflictDoNothing();
	}
}
