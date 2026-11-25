import { Inject, Injectable } from '@nestjs/common';
import { and, asc, count, desc, eq, ilike, inArray, isNull, sql, type SQL } from 'drizzle-orm';
import type { TeamsQuery } from '@focus-sash/contracts';
import {
	formats,
	items,
	matches,
	species,
	teamMembers,
	teams,
	type Database,
} from '@focus-sash/db';
import { escapeLike } from '../../common/database/escapeLike';
import { DATABASE } from '../../database/database.tokens';
import type {
	INewTeam,
	ITeamsRepository,
	ITeamWithMembers,
	NewTeamMember,
	TeamMemberSetChange,
	TeamPasteChange,
	TeamRecord,
} from './TeamsRepository.interface';

@Injectable()
export class TeamsRepository implements ITeamsRepository {
	constructor(@Inject(DATABASE) private readonly db: Database) {}

	private async withMembers(rows: TeamRecord[]): Promise<ITeamWithMembers[]> {
		if (rows.length === 0) {
			return [];
		}
		const memberRows = await this.db
			.select({ member: teamMembers, species, itemSpriteNum: items.spriteNum })
			.from(teamMembers)
			.innerJoin(species, eq(teamMembers.speciesId, species.id))
			// Pastes store the item's display name; Showdown ids are its lowercase alphanumerics.
			.leftJoin(
				items,
				eq(items.id, sql`regexp_replace(lower(${teamMembers.item}), '[^a-z0-9]', '', 'g')`)
			)
			.where(
				inArray(
					teamMembers.teamId,
					rows.map((row) => row.id)
				)
			)
			.orderBy(asc(teamMembers.slot));

		return rows.map((team) => ({
			team,
			members: memberRows
				.filter(({ member }) => member.teamId === team.id)
				.map(({ member, species: memberSpecies, itemSpriteNum }) => ({
					...member,
					species: memberSpecies,
					itemSpriteNum,
				})),
		}));
	}

	private ownedBy(userId: string, teamId: string) {
		return and(eq(teams.userId, userId), eq(teams.id, teamId));
	}

	async findPage(userId: string, { page, pageSize, q, formatId, includeArchived }: TeamsQuery) {
		const conditions: Array<SQL | undefined> = [
			eq(teams.userId, userId),
			q ? ilike(teams.name, `%${escapeLike(q)}%`) : undefined,
			formatId ? eq(teams.formatId, formatId) : undefined,
			includeArchived ? undefined : isNull(teams.archivedAt),
		];
		const where = and(...conditions);

		const [rows, totals] = await Promise.all([
			this.db
				.select()
				.from(teams)
				.where(where)
				.orderBy(desc(teams.isActive), desc(teams.updatedAt), asc(teams.id))
				.limit(pageSize)
				.offset((page - 1) * pageSize),
			this.db.select({ total: count() }).from(teams).where(where),
		]);
		return { items: await this.withMembers(rows), total: totals[0]?.total ?? 0 };
	}

	async findById(userId: string, teamId: string) {
		const rows = await this.db.select().from(teams).where(this.ownedBy(userId, teamId)).limit(1);
		const [found] = await this.withMembers(rows);
		return found ?? null;
	}

	async hasActiveTeam(userId: string) {
		const [row] = await this.db
			.select({ id: teams.id })
			.from(teams)
			.where(and(eq(teams.userId, userId), eq(teams.isActive, true)))
			.limit(1);
		return Boolean(row);
	}

	async isFormatAvailable(formatId: string) {
		const [row] = await this.db
			.select({ id: formats.id })
			.from(formats)
			.where(and(eq(formats.id, formatId), eq(formats.isActive, true)))
			.limit(1);
		return Boolean(row);
	}

	findSpeciesByIds(ids: string[]) {
		return ids.length
			? this.db.select().from(species).where(inArray(species.id, ids))
			: Promise.resolve([]);
	}

	async countSpecies() {
		const [row] = await this.db.select({ total: count() }).from(species);
		return row?.total ?? 0;
	}

	create(team: INewTeam, members: NewTeamMember[]) {
		return this.db.transaction(async (tx) => {
			const [created] = await tx.insert(teams).values(team).returning({ id: teams.id });
			if (!created) {
				throw new Error('Team insert returned no row');
			}
			await tx
				.insert(teamMembers)
				.values(members.map((member) => ({ ...member, teamId: created.id })));
			return created.id;
		});
	}

	async update(userId: string, teamId: string, patch: { name?: string; formatId?: string }) {
		const updated = await this.db
			.update(teams)
			.set(patch)
			.where(this.ownedBy(userId, teamId))
			.returning({ id: teams.id });
		return updated.length > 0;
	}

	async updateMember(
		teamId: string,
		slot: number,
		change: TeamMemberSetChange,
		pasteText: string | null
	) {
		await this.db.transaction(async (tx) => {
			await tx
				.update(teamMembers)
				.set(change)
				.where(and(eq(teamMembers.teamId, teamId), eq(teamMembers.slot, slot)));
			if (pasteText !== null) {
				await tx.update(teams).set({ pasteText }).where(eq(teams.id, teamId));
			}
		});
	}

	async setPaste(teamId: string, change: TeamPasteChange) {
		await this.db.update(teams).set(change).where(eq(teams.id, teamId));
	}

	async replaceMembers(teamId: string, members: NewTeamMember[], change: TeamPasteChange) {
		await this.db.transaction(async (tx) => {
			await tx.delete(teamMembers).where(eq(teamMembers.teamId, teamId));
			await tx.insert(teamMembers).values(members.map((member) => ({ ...member, teamId })));
			await tx.update(teams).set(change).where(eq(teams.id, teamId));
		});
	}

	async activate(userId: string, teamId: string) {
		await this.db.transaction(async (tx) => {
			// Deactivate first: the partial unique index allows only one active team per user.
			await tx
				.update(teams)
				.set({ isActive: false })
				.where(and(eq(teams.userId, userId), eq(teams.isActive, true)));
			await tx.update(teams).set({ isActive: true }).where(this.ownedBy(userId, teamId));
		});
	}

	async setArchivedAt(userId: string, teamId: string, archivedAt: Date | null) {
		await this.db
			.update(teams)
			// An archived team is never the active one (also enforced by a check constraint).
			.set(archivedAt ? { archivedAt, isActive: false } : { archivedAt: null })
			.where(this.ownedBy(userId, teamId));
	}

	async countMatches(teamId: string) {
		const [row] = await this.db
			.select({ total: count() })
			.from(matches)
			.where(eq(matches.teamId, teamId));
		return row?.total ?? 0;
	}

	delete(userId: string, teamId: string) {
		return this.db.transaction(async (tx) => {
			const [own] = await tx
				.select({ id: teams.id })
				.from(teams)
				.where(this.ownedBy(userId, teamId));
			if (!own) {
				return false;
			}
			// Their games, picks, notes, tags and history go with them.
			await tx.delete(matches).where(eq(matches.teamId, teamId));
			await tx.delete(teams).where(eq(teams.id, teamId));
			return true;
		});
	}
}
