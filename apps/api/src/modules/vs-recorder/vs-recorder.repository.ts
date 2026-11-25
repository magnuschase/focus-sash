import { Inject, Injectable } from '@nestjs/common';
import { and, asc, eq, inArray, isNotNull, notInArray, sql } from 'drizzle-orm';
import { alias } from 'drizzle-orm/pg-core';
import {
	archetypes,
	formats,
	games,
	matchArchetypes,
	matches,
	matchupPlanLinks,
	matchupPlans,
	plannedOpponents,
	playerAliases,
	replays,
	species,
	teams,
	type Database,
} from '@focus-sash/db';
import { DATABASE } from '../../database/database.tokens';
import type { IExportPlanRecord, IVsRecorderRepository } from './VsRecorderRepository.interface';

@Injectable()
export class VsRecorderRepository implements IVsRecorderRepository {
	constructor(@Inject(DATABASE) private readonly db: Database) {}

	async findTeam(userId: string, teamId: string) {
		const [row] = await this.db
			.select({
				id: teams.id,
				name: teams.name,
				pasteUrl: teams.pasteUrl,
				formatName: formats.name,
				regulation: formats.regulation,
			})
			.from(teams)
			.innerJoin(formats, eq(formats.id, teams.formatId))
			.where(and(eq(teams.userId, userId), eq(teams.id, teamId)))
			.limit(1);
		return row ?? null;
	}

	async findShowdownNames(userId: string) {
		const rows = await this.db
			.select({ handle: playerAliases.handle })
			.from(playerAliases)
			.where(and(eq(playerAliases.userId, userId), eq(playerAliases.platform, 'SHOWDOWN')))
			.orderBy(asc(playerAliases.createdAt));
		return rows.map((row) => row.handle);
	}

	findReplayGames(userId: string, teamId: string, excludeMatchIds: string[]) {
		return this.db
			.select({
				matchId: matches.id,
				bestOf: matches.bestOf,
				opponentName: matches.opponentName,
				matchNotes: matches.notes,
				gameNumber: games.gameNumber,
				result: games.result,
				notes: games.notes,
				playedAt: sql<Date>`coalesce(${games.playedAt}, ${matches.playedAt})`.mapWith(
					(value: string | Date) => new Date(value)
				),
				replayId: replays.id,
				replayPassword: replays.password,
				log: replays.log,
			})
			.from(games)
			.innerJoin(matches, eq(matches.id, games.matchId))
			.innerJoin(replays, eq(replays.id, games.replayId))
			.where(
				and(
					eq(matches.userId, userId),
					eq(matches.teamId, teamId),
					excludeMatchIds.length ? notInArray(matches.id, excludeMatchIds) : undefined
				)
			)
			.orderBy(asc(sql`coalesce(${games.playedAt}, ${matches.playedAt})`), asc(games.gameNumber));
	}

	async findTagNames(matchIds: string[]) {
		const names = new Map<string, string[]>();
		if (!matchIds.length) {
			return names;
		}
		const rows = await this.db
			.select({ matchId: matchArchetypes.matchId, name: archetypes.name })
			.from(matchArchetypes)
			.innerJoin(archetypes, eq(archetypes.id, matchArchetypes.archetypeId))
			.where(and(inArray(matchArchetypes.matchId, matchIds), eq(matchArchetypes.hidden, false)))
			.orderBy(asc(archetypes.name));
		rows.forEach(({ matchId, name }) => names.set(matchId, [...(names.get(matchId) ?? []), name]));
		return names;
	}

	async findFormatOfRegulation(regulation: string) {
		const [row] = await this.db
			.select({ id: formats.id })
			.from(formats)
			.where(and(eq(formats.regulation, regulation), eq(formats.isActive, true)))
			.limit(1);
		return row?.id ?? null;
	}

	async findPastedPlans(teamId: string): Promise<IExportPlanRecord[]> {
		const opponents = await this.db
			.select({
				id: plannedOpponents.id,
				name: plannedOpponents.name,
				notes: plannedOpponents.notes,
				pasteUrl: plannedOpponents.pasteUrl,
			})
			.from(plannedOpponents)
			.where(and(eq(plannedOpponents.teamId, teamId), isNotNull(plannedOpponents.pasteUrl)))
			.orderBy(asc(plannedOpponents.position));
		if (!opponents.length) {
			return [];
		}
		const [leadA, leadB, backA, backB] = ['lead_a', 'lead_b', 'back_a', 'back_b'].map((name) =>
			alias(species, name)
		);
		if (!leadA || !leadB || !backA || !backB) {
			return [];
		}
		const planRows = await this.db
			.select({
				id: matchupPlans.id,
				plannedOpponentId: matchupPlans.plannedOpponentId,
				leadA: leadA.name,
				leadB: leadB.name,
				backA: backA.name,
				backB: backB.name,
				notes: matchupPlans.notes,
			})
			.from(matchupPlans)
			.innerJoin(leadA, eq(leadA.id, matchupPlans.leadA))
			.innerJoin(leadB, eq(leadB.id, matchupPlans.leadB))
			.leftJoin(backA, eq(backA.id, matchupPlans.backA))
			.leftJoin(backB, eq(backB.id, matchupPlans.backB))
			.where(
				inArray(
					matchupPlans.plannedOpponentId,
					opponents.map((opponent) => opponent.id)
				)
			)
			.orderBy(asc(matchupPlans.position));
		const linkRows = planRows.length
			? await this.db
					.select({
						planId: matchupPlanLinks.planId,
						url: matchupPlanLinks.url,
						note: matchupPlanLinks.note,
					})
					.from(matchupPlanLinks)
					.where(
						inArray(
							matchupPlanLinks.planId,
							planRows.map((plan) => plan.id)
						)
					)
					.orderBy(asc(matchupPlanLinks.position))
			: [];
		return opponents.map(({ id, name, notes, pasteUrl }) => ({
			name,
			notes,
			pasteUrl: pasteUrl ?? '',
			plans: planRows
				.filter((plan) => plan.plannedOpponentId === id)
				.map((plan) => ({
					leads: [plan.leadA, plan.leadB],
					back: [plan.backA, plan.backB].filter((back) => back !== null),
					notes: plan.notes,
					links: linkRows
						.filter((link) => link.planId === plan.id)
						.map(({ url, note }) => ({ url, note })),
				})),
		}));
	}
}
