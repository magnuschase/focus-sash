import { Inject, Injectable } from '@nestjs/common';
import {
	and,
	asc,
	count,
	desc,
	eq,
	exists,
	inArray,
	isNotNull,
	isNull,
	max,
	notInArray,
	or,
	sql,
	type SQL,
} from 'drizzle-orm';
import { alias } from 'drizzle-orm/pg-core';
import type {
	CreatePlannedOpponent,
	PlannedOpponentSource,
	PlannedOpponentsQuery,
	SavePlannedOpponent,
} from '@focus-sash/contracts';
import {
	archetypeAppliesTo,
	archetypes,
	findArchetypeGroups,
	findMegaDex,
	findOrCreateTags,
	games,
	matches,
	matchupPlanLinks,
	matchupPlans,
	opponentTeamMembers,
	plannedOpponentArchetypes,
	plannedOpponentMembers,
	plannedOpponents,
	replays,
	species,
	teamMembers,
	teams,
	type Database,
	type DatabaseExecutor,
} from '@focus-sash/db';
import { toId } from '@focus-sash/integrations';
import { DATABASE } from '../../database/database.tokens';
import type {
	IPlannedOpponentRecord,
	IPlannerMatchRecord,
	IPlannerRepository,
} from './PlannerRepository.interface';

const memberSpecies = alias(species, 'member_species');
const wantedSpecies = alias(species, 'wanted_species');

@Injectable()
export class PlannerRepository implements IPlannerRepository {
	constructor(@Inject(DATABASE) private readonly db: Database) {}

	async findOwnTeamFormat(userId: string, teamId: string) {
		const [team] = await this.db
			.select({ formatId: teams.formatId })
			.from(teams)
			.where(and(eq(teams.userId, userId), eq(teams.id, teamId)))
			.limit(1);
		return team?.formatId ?? null;
	}

	async findTeamSpecies(teamId: string) {
		const rows = await this.db
			.select({ speciesId: teamMembers.speciesId })
			.from(teamMembers)
			.where(eq(teamMembers.teamId, teamId))
			.orderBy(asc(teamMembers.slot));
		return rows.map((row) => row.speciesId);
	}

	async findPage(
		userId: string,
		{ teamId, species: wanted = [], page, pageSize }: PlannedOpponentsQuery
	) {
		const where = and(
			eq(plannedOpponents.userId, userId),
			eq(plannedOpponents.teamId, teamId),
			...wanted.map((speciesId) => this.hasSpecies(speciesId))
		);
		const [rows, totals] = await Promise.all([
			this.db
				.select({ id: plannedOpponents.id })
				.from(plannedOpponents)
				.where(where)
				.orderBy(asc(plannedOpponents.position), asc(plannedOpponents.createdAt))
				.limit(pageSize)
				.offset((page - 1) * pageSize),
			this.db.select({ total: count() }).from(plannedOpponents).where(where),
		]);
		return {
			items: await this.load(
				inArray(
					plannedOpponents.id,
					rows.map((row) => row.id)
				),
				rows.length
			),
			total: totals[0]?.total ?? 0,
		};
	}

	async findOne(userId: string, plannedOpponentId: string) {
		const [record] = await this.load(
			and(eq(plannedOpponents.userId, userId), eq(plannedOpponents.id, plannedOpponentId)),
			1
		);
		return record ?? null;
	}

	async findIdsOfTeam(teamId: string) {
		const rows = await this.db
			.select({ id: plannedOpponents.id })
			.from(plannedOpponents)
			.where(eq(plannedOpponents.teamId, teamId));
		return rows.map((row) => row.id);
	}

	async findPasteUrlsOfTeam(teamId: string) {
		const rows = await this.db
			.select({ pasteUrl: plannedOpponents.pasteUrl })
			.from(plannedOpponents)
			.where(and(eq(plannedOpponents.teamId, teamId), isNotNull(plannedOpponents.pasteUrl)));
		return rows.flatMap((row) => (row.pasteUrl ? [row.pasteUrl] : []));
	}

	findSpecies(ids: string[]) {
		if (!ids.length) {
			return Promise.resolve([]);
		}
		return this.db
			.select({ id: species.id, name: species.name, spriteId: species.spriteId })
			.from(species)
			.where(inArray(species.id, [...new Set(ids)]));
	}

	async findBaseSpecies() {
		const rows = await this.db
			.select({ id: species.id, baseSpecies: species.baseSpecies })
			.from(species);
		return new Map(rows.map((row) => [row.id, toId(row.baseSpecies)]));
	}

	async findSameAs() {
		const rows = await this.db.select({ id: species.id, sameAs: species.sameAs }).from(species);
		return new Map(rows.map((row) => [row.id, row.sameAs ?? row.id]));
	}

	findMegaDex(lookups: Parameters<typeof findMegaDex>[1]) {
		return findMegaDex(this.db, lookups);
	}

	async isOwnMatch(userId: string, matchId: string) {
		const [match] = await this.db
			.select({ id: matches.id })
			.from(matches)
			.where(and(eq(matches.userId, userId), eq(matches.id, matchId)))
			.limit(1);
		return Boolean(match);
	}

	async findTeamMatches(
		userId: string,
		teamId: string,
		excludeMatchIds: string[]
	): Promise<IPlannerMatchRecord[]> {
		const rows = await this.db
			.select({
				id: matches.id,
				opponentName: matches.opponentName,
				playedAt: matches.playedAt,
				bestOf: matches.bestOf,
				result: matches.result,
			})
			.from(matches)
			.where(
				and(
					eq(matches.userId, userId),
					eq(matches.teamId, teamId),
					excludeMatchIds.length ? notInArray(matches.id, excludeMatchIds) : undefined
				)
			)
			.orderBy(desc(matches.playedAt));
		if (!rows.length) {
			return [];
		}
		const matchIds = rows.map((row) => row.id);
		const [gameRows, memberRows] = await Promise.all([
			this.db
				.select({
					matchId: games.matchId,
					gameNumber: games.gameNumber,
					result: games.result,
					replayId: replays.id,
					replayPassword: replays.password,
				})
				.from(games)
				.leftJoin(replays, eq(replays.id, games.replayId))
				.where(inArray(games.matchId, matchIds))
				.orderBy(asc(games.gameNumber)),
			this.db
				.select({ matchId: opponentTeamMembers.matchId, speciesId: opponentTeamMembers.speciesId })
				.from(opponentTeamMembers)
				.where(inArray(opponentTeamMembers.matchId, matchIds))
				.orderBy(asc(opponentTeamMembers.slot)),
		]);
		return rows.map((row) => {
			const played = gameRows.filter((game) => game.matchId === row.id);
			return {
				...row,
				gameResults: played.map((game) => game.result),
				replays: played.flatMap(({ gameNumber, replayId, replayPassword }) =>
					replayId ? [{ gameNumber, id: replayId, password: replayPassword }] : []
				),
				six: memberRows
					.filter((member) => member.matchId === row.id)
					.map((member) => member.speciesId),
			};
		});
	}

	findArchetypeEdits(plannedOpponentIds: string[], formatId: string) {
		if (!plannedOpponentIds.length) {
			return Promise.resolve([]);
		}
		return this.db
			.select({
				plannedOpponentId: plannedOpponentArchetypes.plannedOpponentId,
				id: archetypes.id,
				name: archetypes.name,
				color: archetypes.color,
				hidden: plannedOpponentArchetypes.hidden,
			})
			.from(plannedOpponentArchetypes)
			.innerJoin(archetypes, eq(archetypes.id, plannedOpponentArchetypes.archetypeId))
			.where(
				and(
					inArray(plannedOpponentArchetypes.plannedOpponentId, plannedOpponentIds),
					archetypeAppliesTo(formatId)
				)
			);
	}

	async findTaggableArchetypes(userId: string, formatId: string) {
		const rows = await this.db
			.select({ id: archetypes.id })
			.from(archetypes)
			.where(
				and(
					archetypeAppliesTo(formatId),
					or(isNull(archetypes.userId), eq(archetypes.userId, userId))
				)
			);
		return rows.map((row) => row.id);
	}

	async setArchetypes(
		{ id, userId, formatId }: { id: string; userId: string; formatId: string },
		archetypeIds: string[],
		names: string[],
		unwanted: string[]
	) {
		await this.db.transaction(async (tx) => {
			const named = await findOrCreateTags(tx, { userId, formatId }, names);
			const wanted = [...new Set([...archetypeIds, ...named])];
			await tx
				.delete(plannedOpponentArchetypes)
				.where(eq(plannedOpponentArchetypes.plannedOpponentId, id));
			// What the user keeps is theirs; what they took off stays off, whatever the six fits.
			const rows = [
				...wanted.map((archetypeId) => ({ plannedOpponentId: id, archetypeId, hidden: false })),
				...[...new Set(unwanted)]
					.filter((archetypeId) => !wanted.includes(archetypeId))
					.map((archetypeId) => ({ plannedOpponentId: id, archetypeId, hidden: true })),
			];
			if (rows.length) {
				await tx.insert(plannedOpponentArchetypes).values(rows);
			}
		});
	}

	async findArchetypeRules(userId: string, formatId: string) {
		const rows = await this.db
			.select({
				id: archetypes.id,
				name: archetypes.name,
				color: archetypes.color,
				tagThreshold: archetypes.tagThreshold,
			})
			.from(archetypes)
			.where(
				and(
					or(isNull(archetypes.userId), eq(archetypes.userId, userId)),
					archetypeAppliesTo(formatId),
					isNotNull(archetypes.tagThreshold)
				)
			)
			.orderBy(asc(sql`lower(${archetypes.name})`));
		if (!rows.length) {
			return [];
		}
		const groups = await findArchetypeGroups(
			this.db,
			rows.map((row) => row.id)
		);
		return rows.map((row) => ({
			id: row.id,
			name: row.name,
			color: row.color,
			tagThreshold: row.tagThreshold ?? 0,
			groups: groups.get(row.id) ?? [],
		}));
	}

	create(userId: string, input: CreatePlannedOpponent & { source: PlannedOpponentSource }) {
		return this.db.transaction(async (tx) => {
			const [last] = await tx
				.select({ position: max(plannedOpponents.position) })
				.from(plannedOpponents)
				.where(eq(plannedOpponents.teamId, input.teamId));
			const [row] = await tx
				.insert(plannedOpponents)
				.values({
					userId,
					teamId: input.teamId,
					name: input.name,
					notes: input.notes,
					color: input.color,
					position: (last?.position ?? -1) + 1,
					source: input.source,
					sourceMatchId: input.sourceMatchId ?? null,
					pasteUrl: input.pasteUrl,
				})
				.returning({ id: plannedOpponents.id });
			if (!row) {
				throw new Error('The planned opponent was not stored');
			}
			await this.writeTeamAndPlans(tx, row.id, input);
			return row.id;
		});
	}

	update(plannedOpponentId: string, input: SavePlannedOpponent, version: number) {
		return this.db.transaction(async (tx) => {
			const updated = await tx
				.update(plannedOpponents)
				.set({
					name: input.name,
					notes: input.notes,
					color: input.color,
					pasteUrl: input.pasteUrl,
					version: sql`${plannedOpponents.version} + 1`,
				})
				.where(
					and(eq(plannedOpponents.id, plannedOpponentId), eq(plannedOpponents.version, version))
				)
				.returning({ id: plannedOpponents.id });
			if (!updated.length) {
				return false;
			}
			await tx
				.delete(plannedOpponentMembers)
				.where(eq(plannedOpponentMembers.plannedOpponentId, plannedOpponentId));
			await tx.delete(matchupPlans).where(eq(matchupPlans.plannedOpponentId, plannedOpponentId));
			await this.writeTeamAndPlans(tx, plannedOpponentId, input);
			return true;
		});
	}

	async delete(plannedOpponentId: string) {
		await this.db.delete(plannedOpponents).where(eq(plannedOpponents.id, plannedOpponentId));
	}

	async reorder(teamId: string, ids: string[]) {
		// One statement, so the new order is stored whole or not at all.
		await this.db
			.update(plannedOpponents)
			.set({
				position: sql`case ${plannedOpponents.id} ${sql.join(
					ids.map((id, position) => sql`when ${id}::uuid then ${position}::integer`),
					sql` `
				)} end`,
			})
			.where(and(eq(plannedOpponents.teamId, teamId), inArray(plannedOpponents.id, ids)));
	}

	/** Whether a planned opponent has the species, or a form of its base species, in its six. */
	private hasSpecies(speciesId: string) {
		return exists(
			this.db
				.select({ one: sql`1` })
				.from(plannedOpponentMembers)
				.innerJoin(memberSpecies, eq(memberSpecies.id, plannedOpponentMembers.speciesId))
				.innerJoin(wantedSpecies, eq(wantedSpecies.id, speciesId))
				.where(
					and(
						eq(plannedOpponentMembers.plannedOpponentId, plannedOpponents.id),
						eq(memberSpecies.baseSpecies, wantedSpecies.baseSpecies)
					)
				)
		);
	}

	private async writeTeamAndPlans(
		tx: DatabaseExecutor,
		plannedOpponentId: string,
		{ opponentTeam, plans }: Pick<SavePlannedOpponent, 'opponentTeam' | 'plans'>
	) {
		await tx.insert(plannedOpponentMembers).values(
			opponentTeam.map((member, index) => ({
				plannedOpponentId,
				slot: index + 1,
				speciesId: member.speciesId,
				item: member.item,
				ability: member.ability,
				nature: member.nature,
				evs: member.evs,
				moves: member.moves,
			}))
		);
		if (!plans.length) {
			return;
		}
		const stored = await tx
			.insert(matchupPlans)
			.values(
				plans.map((plan, position) => ({
					plannedOpponentId,
					position,
					leadA: plan.leads[0] ?? '',
					leadB: plan.leads[1] ?? '',
					backA: plan.back[0] ?? null,
					backB: plan.back[1] ?? null,
					notes: plan.notes,
				}))
			)
			.returning({ id: matchupPlans.id, position: matchupPlans.position });
		const links = stored.flatMap(({ id, position: planPosition }) =>
			(plans[planPosition]?.links ?? []).map((link, position) => ({
				planId: id,
				position,
				url: link.url,
				note: link.note,
			}))
		);
		if (links.length) {
			await tx.insert(matchupPlanLinks).values(links);
		}
	}

	/** Planned opponents with their six and plans, in the planner's order. */
	private async load(where: SQL | undefined, limit: number): Promise<IPlannedOpponentRecord[]> {
		if (!limit) {
			return [];
		}
		const rows = await this.db
			.select({
				id: plannedOpponents.id,
				teamId: plannedOpponents.teamId,
				name: plannedOpponents.name,
				notes: plannedOpponents.notes,
				color: plannedOpponents.color,
				position: plannedOpponents.position,
				source: plannedOpponents.source,
				sourceMatchId: plannedOpponents.sourceMatchId,
				pasteUrl: plannedOpponents.pasteUrl,
				version: plannedOpponents.version,
				updatedAt: plannedOpponents.updatedAt,
			})
			.from(plannedOpponents)
			.where(where)
			.orderBy(asc(plannedOpponents.position), asc(plannedOpponents.createdAt))
			.limit(limit);
		if (!rows.length) {
			return [];
		}
		const ids = rows.map((row) => row.id);
		const [memberRows, planRows, linkRows] = await Promise.all([
			this.db
				.select()
				.from(plannedOpponentMembers)
				.where(inArray(plannedOpponentMembers.plannedOpponentId, ids))
				.orderBy(asc(plannedOpponentMembers.slot)),
			this.db
				.select()
				.from(matchupPlans)
				.where(inArray(matchupPlans.plannedOpponentId, ids))
				.orderBy(asc(matchupPlans.position)),
			this.db
				.select({
					planId: matchupPlanLinks.planId,
					url: matchupPlanLinks.url,
					note: matchupPlanLinks.note,
				})
				.from(matchupPlanLinks)
				.innerJoin(matchupPlans, eq(matchupPlans.id, matchupPlanLinks.planId))
				.where(inArray(matchupPlans.plannedOpponentId, ids))
				.orderBy(asc(matchupPlanLinks.position)),
		]);
		return rows.map((row) => ({
			...row,
			members: memberRows
				.filter((member) => member.plannedOpponentId === row.id)
				.map(({ speciesId, item, ability, nature, evs, moves }) => ({
					speciesId,
					item,
					ability,
					nature,
					evs,
					moves,
				})),
			plans: planRows
				.filter((plan) => plan.plannedOpponentId === row.id)
				.map(({ id, leadA, leadB, backA, backB, notes }) => ({
					id,
					leadA,
					leadB,
					backA,
					backB,
					notes,
					links: linkRows
						.filter((link) => link.planId === id)
						.map(({ url, note }) => ({ url, note })),
				})),
		}));
	}
}
