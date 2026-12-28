import { Inject, Injectable } from '@nestjs/common';
import { and, eq, inArray, isNull } from 'drizzle-orm';
import {
	applySourceState,
	games,
	loadSourceState,
	matches,
	opponentTeamMembers,
	recordMatchRevision,
	retagMatches,
	sameSourceState,
	species,
	teams,
	tournamentEntries,
	tournaments,
	user,
	type Database,
	type ITournamentPhase,
} from '@focus-sash/db';
import { DATABASE } from '../database/database.tokens';
import type { IRoundMatch } from './RoundMatch.interface';
import type { RoundSync } from './RoundSync.type';
import { toSourceState } from './toSourceState';
import type { ITournamentEntryRecord } from './TournamentEntryRecord.interface';

const entryColumns = {
	userId: tournamentEntries.userId,
	tournamentId: tournamentEntries.tournamentId,
	source: tournaments.source,
	externalId: tournaments.externalId,
	name: tournaments.name,
	// The team's: Pokedata names no format, and another user may have stored the tournament with theirs.
	formatId: teams.formatId,
	startsAt: tournaments.startsAt,
	finishedAt: tournaments.finishedAt,
	teamId: tournamentEntries.teamId,
	player: tournamentEntries.player,
	followed: tournamentEntries.followed,
};

@Injectable()
export class TournamentsRepository {
	constructor(@Inject(DATABASE) private readonly db: Database) {}

	async findEntry(userId: string, tournamentId: string): Promise<ITournamentEntryRecord | null> {
		const [entry] = await this.db
			.select(entryColumns)
			.from(tournamentEntries)
			.innerJoin(tournaments, eq(tournaments.id, tournamentEntries.tournamentId))
			.innerJoin(teams, eq(teams.id, tournamentEntries.teamId))
			.where(
				and(eq(tournamentEntries.userId, userId), eq(tournamentEntries.tournamentId, tournamentId))
			)
			.limit(1);
		return entry ?? null;
	}

	/** Followed entries of tournaments not seen finished yet. */
	findFollowedEntries(): Promise<ITournamentEntryRecord[]> {
		return this.db
			.select(entryColumns)
			.from(tournamentEntries)
			.innerJoin(tournaments, eq(tournaments.id, tournamentEntries.tournamentId))
			.innerJoin(teams, eq(teams.id, tournamentEntries.teamId))
			.innerJoin(user, eq(user.id, tournamentEntries.userId))
			.where(
				and(
					eq(tournamentEntries.followed, true),
					isNull(tournaments.finishedAt),
					// A deactivated account is not worked on; its follows pick up if it comes back.
					eq(user.banned, false)
				)
			);
	}

	async updateTournament(
		tournamentId: string,
		fields: {
			name: string;
			players: number;
			phases: ITournamentPhase[];
			finishedAt: Date | null;
			syncedAt: Date;
		}
	) {
		await this.db.update(tournaments).set(fields).where(eq(tournaments.id, tournamentId));
	}

	async updateEntry(
		userId: string,
		tournamentId: string,
		fields: Partial<{
			placing: number | null;
			wins: number;
			losses: number;
			ties: number;
			droppedRound: number | null;
			followed: boolean;
			syncedAt: Date;
		}>
	) {
		await this.db
			.update(tournamentEntries)
			.set(fields)
			.where(
				and(eq(tournamentEntries.userId, userId), eq(tournamentEntries.tournamentId, tournamentId))
			);
	}

	/** Keys of the tournament's rounds the user has as matches. */
	async findImportedRounds(userId: string, tournamentId: string) {
		const rows = await this.db
			.select({ key: matches.tournamentRoundKey })
			.from(matches)
			.where(and(eq(matches.userId, userId), eq(matches.tournamentId, tournamentId)));
		return new Set(rows.flatMap((row) => (row.key ? [row.key] : [])));
	}

	async findKnownSpecies(ids: string[]) {
		const unique = [...new Set(ids)];
		const rows = unique.length
			? await this.db.select({ id: species.id }).from(species).where(inArray(species.id, unique))
			: [];
		return new Set(rows.map((row) => row.id));
	}

	/**
	 * Stores a round as a match with its games and opponent team, tags it with the archetypes it
	 * fits and records the import as its first revision. False when the round was there already.
	 */
	saveRound(round: IRoundMatch) {
		return this.db.transaction(async (tx) => {
			const [match] = await tx
				.insert(matches)
				.values({
					userId: round.userId,
					teamId: round.teamId,
					formatId: round.formatId,
					source: round.source,
					opponentName: round.opponentName,
					roundLabel: round.roundLabel,
					bestOf: round.bestOf,
					result: round.result,
					playedAt: round.playedAt,
					tournamentId: round.tournamentId,
					tournamentRoundKey: round.roundKey,
					sourceState: toSourceState(round),
				})
				.onConflictDoNothing()
				.returning({ id: matches.id });
			if (!match) {
				return false;
			}
			if (round.opponentTeam.length) {
				await tx.insert(opponentTeamMembers).values(
					round.opponentTeam.map((member, index) => ({
						matchId: match.id,
						slot: index + 1,
						...member,
					}))
				);
			}
			await tx.insert(games).values(
				round.games.map((result, index) => ({
					matchId: match.id,
					userId: round.userId,
					gameNumber: index + 1,
					result,
				}))
			);
			await retagMatches(tx, { matchIds: [match.id] });
			await recordMatchRevision(tx, { matchId: match.id, source: 'IMPORT' });
			return true;
		});
	}

	/**
	 * Brings a round imported before up to what its source says now. A match whose fields from the
	 * source the user left alone follows it (a SYNC revision); one they changed keeps their version,
	 * and the source's waits as a proposal for them to take or keep.
	 */
	syncRound(round: IRoundMatch): Promise<RoundSync> {
		return this.db.transaction(async (tx) => {
			const [match] = await tx
				.select({
					id: matches.id,
					sourceState: matches.sourceState,
					sourceProposal: matches.sourceProposal,
				})
				.from(matches)
				.where(
					and(
						eq(matches.userId, round.userId),
						eq(matches.tournamentId, round.tournamentId),
						eq(matches.tournamentRoundKey, round.roundKey)
					)
				)
				.for('update');
			if (!match) {
				return 'UNCHANGED';
			}
			const fresh = toSourceState(round);
			if (!match.sourceState || sameSourceState(fresh, match.sourceState)) {
				// The source says what it said: a proposal it no longer makes goes.
				await tx
					.update(matches)
					.set({ sourceState: match.sourceState ?? fresh, sourceProposal: null })
					.where(eq(matches.id, match.id));
				return 'UNCHANGED';
			}
			const current = await loadSourceState(tx, match.id);
			if (current && sameSourceState(current, match.sourceState)) {
				await applySourceState(tx, match.id, fresh);
				return 'UPDATED';
			}
			if (!match.sourceProposal || !sameSourceState(fresh, match.sourceProposal)) {
				await tx.update(matches).set({ sourceProposal: fresh }).where(eq(matches.id, match.id));
			}
			return 'TO_REVIEW';
		});
	}
}
