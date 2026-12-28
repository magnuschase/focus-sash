import { Inject, Injectable } from '@nestjs/common';
import { deriveMatchResult, type ImportJobError } from '@focus-sash/contracts';
import { and, asc, eq, exists, gt, inArray, isNull, lt, not, sql } from 'drizzle-orm';
import { alias } from 'drizzle-orm/pg-core';
import {
	findOrCreateTags,
	findSheetNames,
	formats,
	gamePicks,
	games,
	importJobReplays,
	importJobs,
	isUniqueViolation,
	matchArchetypes,
	matches,
	opponentTeamMembers,
	plannedOpponents,
	playerAliases,
	recordMatchRevision,
	retagMatches,
	replays,
	species,
	teamMembers,
	teams,
	type Database,
	type DatabaseExecutor,
	type IFiledGame,
	type IFiledMatch,
	type IFiledPick,
	type IImportedSet,
} from '@focus-sash/db';
import {
	fillOpponentSets,
	parseShowteams,
	toId,
	type IShowteamSet,
	type ITeamCandidate,
} from '@focus-sash/integrations';
import { DATABASE } from '../database/database.tokens';
import type { IImportedPick } from './ImportedGame.interface';
import type { ReplayResult } from './ReplayResult.type';
import type { IImportedNotes } from './ImportedNotes.interface';
import type { ISaveGameInput } from './SaveGameInput.interface';

export type ReplayRecord = typeof replays.$inferSelect;
export type ImportJobRecord = typeof importJobs.$inferSelect;

/** Replay rows per insert statement (three bind parameters each, well under Postgres' limit). */
const INSERT_CHUNK_SIZE = 1_000;

/** Every Pokémon a team file names in a match. */
const speciesOfFiled = ({ games: filedGames }: IFiledMatch) =>
	filedGames.flatMap((game) =>
		[...game.picks, ...game.opponentPicks].map((pick) => pick.speciesId)
	);

/** The picks a team file has for a side, or the replay's when it has none. */
const picksOr = (filed: IFiledPick[] | undefined, fromReplay: IImportedPick[]) =>
	filed?.length
		? filed.map(({ speciesId, ...pick }) => ({ name: speciesId, ...pick }))
		: fromReplay;

const toDate = (value: string | null | undefined) => (value ? new Date(value) : null);

/** Pick rows for one side: unknown species are left out, a species is kept once. */
const toPickRows = (
	gameId: string,
	side: 'SELF' | 'OPPONENT',
	picks: IImportedPick[],
	known: Set<string>
) => {
	const seen = new Set<string>();
	return picks.flatMap((pick, index) => {
		const speciesId = toId(pick.name);
		if (!known.has(speciesId) || seen.has(speciesId)) {
			return [];
		}
		seen.add(speciesId);
		return [
			{
				gameId,
				side,
				pickOrder: index + 1,
				speciesId,
				megaEvolved: pick.megaEvolved,
				megaTurn: pick.megaEvolved ? pick.megaTurn : null,
			},
		];
	});
};

@Injectable()
export class ImportsRepository {
	constructor(@Inject(DATABASE) private readonly db: Database) {}

	/**
	 * Starts the user's oldest queued job; null when nothing is queued or one of their jobs is
	 * already running (two workers racing for the same user hit `import_jobs_one_running_per_user`).
	 */
	async claimNextJob(userId: string, now: Date): Promise<ImportJobRecord | null> {
		const running = alias(importJobs, 'running');
		const next = this.db
			.select({ id: importJobs.id })
			.from(importJobs)
			.where(
				and(
					eq(importJobs.userId, userId),
					eq(importJobs.status, 'QUEUED'),
					not(
						exists(
							this.db
								.select({ id: running.id })
								.from(running)
								.where(and(eq(running.userId, userId), eq(running.status, 'RUNNING')))
						)
					)
				)
			)
			.orderBy(asc(importJobs.createdAt), asc(importJobs.id))
			.limit(1)
			.for('update', { skipLocked: true });
		try {
			const [job] = await this.db
				.update(importJobs)
				.set({
					status: 'RUNNING',
					startedAt: sql`coalesce(${importJobs.startedAt}, ${now})`,
					heartbeatAt: now,
					attempts: sql`${importJobs.attempts} + 1`,
				})
				.where(inArray(importJobs.id, next))
				.returning();
			return job ?? null;
		} catch (error) {
			if (isUniqueViolation(error, 'import_jobs_one_running_per_user')) {
				return null;
			}
			throw error;
		}
	}

	/** Owner of a job, or null when it no longer exists. */
	async findJobOwner(jobId: string) {
		const [job] = await this.db
			.select({ userId: importJobs.userId })
			.from(importJobs)
			.where(eq(importJobs.id, jobId))
			.limit(1);
		return job?.userId ?? null;
	}

	/** Users with queued imports and none running: the queue sweep starts them. */
	async findWaitingUsers() {
		const running = alias(importJobs, 'running');
		const rows = await this.db
			.selectDistinct({ userId: importJobs.userId })
			.from(importJobs)
			.where(
				and(
					eq(importJobs.status, 'QUEUED'),
					not(
						exists(
							this.db
								.select({ id: running.id })
								.from(running)
								.where(and(eq(running.userId, importJobs.userId), eq(running.status, 'RUNNING')))
						)
					)
				)
			);
		return rows.map((row) => row.userId);
	}

	/**
	 * Refreshes the heartbeat of the run that claimed the job as `attempt`. False when that run no
	 * longer owns the job (it was taken over after a stall), so it must stop.
	 */
	async touchJob(jobId: string, attempt: number, now: Date) {
		const touched = await this.db
			.update(importJobs)
			.set({ heartbeatAt: now })
			.where(
				and(
					eq(importJobs.id, jobId),
					eq(importJobs.status, 'RUNNING'),
					eq(importJobs.attempts, attempt)
				)
			)
			.returning({ id: importJobs.id });
		return touched.length > 0;
	}

	/**
	 * Takes back jobs whose worker stopped sending heartbeats before `before`: they are queued again
	 * (the next run resumes from the pending replays) or, after `maxAttempts` runs, failed.
	 */
	async requeueStalledJobs(before: Date, now: Date, maxAttempts: number) {
		const stalled = and(eq(importJobs.status, 'RUNNING'), lt(importJobs.heartbeatAt, before));
		const failed = await this.db
			.update(importJobs)
			.set({
				status: 'FAILED',
				finishedAt: now,
				errorCode: 'IMPORT_INTERRUPTED',
				errorMessage: 'The import kept getting interrupted. Start it again.',
			})
			.where(and(stalled, sql`${importJobs.attempts} >= ${maxAttempts}`))
			.returning({ id: importJobs.id, userId: importJobs.userId });
		const requeued = await this.db
			.update(importJobs)
			.set({ status: 'QUEUED', heartbeatAt: null })
			.where(stalled)
			.returning({ id: importJobs.id, userId: importJobs.userId });
		return { failed, requeued };
	}

	async findJob(jobId: string): Promise<ImportJobRecord | null> {
		const [job] = await this.db.select().from(importJobs).where(eq(importJobs.id, jobId)).limit(1);
		return job ?? null;
	}

	/**
	 * Finishes the run that claimed the job as `attempt` (a run that lost the job changes nothing).
	 * `error` says why the whole import stopped; failures of single replays are on their rows.
	 */
	async finishJob(
		job: { id: string; attempts: number },
		status: 'SUCCEEDED' | 'FAILED',
		finishedAt: Date,
		error: ImportJobError | null = null
	) {
		await this.db
			.update(importJobs)
			.set({
				status,
				finishedAt,
				heartbeatAt: null,
				errorCode: error?.code ?? null,
				errorMessage: error?.message ?? null,
			})
			.where(
				and(
					eq(importJobs.id, job.id),
					eq(importJobs.status, 'RUNNING'),
					eq(importJobs.attempts, job.attempts)
				)
			);
	}

	async hasReplays(jobId: string) {
		const [row] = await this.db
			.select({ position: importJobReplays.position })
			.from(importJobReplays)
			.where(eq(importJobReplays.jobId, jobId))
			.limit(1);
		return Boolean(row);
	}

	/** Stores the replays a username search found, in order, and sets the job's total. */
	async addReplays(jobId: string, urls: string[]) {
		await this.db.transaction(async (tx) => {
			for (let start = 0; start < urls.length; start += INSERT_CHUNK_SIZE) {
				// eslint-disable-next-line no-await-in-loop -- chunks run sequentially inside one transaction
				await tx.insert(importJobReplays).values(
					urls.slice(start, start + INSERT_CHUNK_SIZE).map((url, index) => ({
						jobId,
						position: start + index + 1,
						url,
					}))
				);
			}
			await tx.update(importJobs).set({ total: urls.length }).where(eq(importJobs.id, jobId));
		});
	}

	/** Up to `limit` replays still to import, in order, after `afterPosition`. */
	findPendingReplays(jobId: string, afterPosition: number, limit: number) {
		return this.db
			.select({ position: importJobReplays.position, url: importJobReplays.url })
			.from(importJobReplays)
			.where(
				and(
					eq(importJobReplays.jobId, jobId),
					eq(importJobReplays.status, 'PENDING'),
					gt(importJobReplays.position, afterPosition)
				)
			)
			.orderBy(asc(importJobReplays.position))
			.limit(limit);
	}

	/**
	 * Stores what happened to a replay and counts it on the job, in one transaction. A replay that
	 * is no longer pending (already recorded) is left alone, so it is never counted twice.
	 */
	async recordReplay(jobId: string, position: number, result: ReplayResult, processedAt: Date) {
		const counter = {
			IMPORTED: { imported: sql`${importJobs.imported} + 1` },
			SKIPPED: { skipped: sql`${importJobs.skipped} + 1` },
			FAILED: { failed: sql`${importJobs.failed} + 1` },
		}[result.status];
		await this.db.transaction(async (tx) => {
			const recorded = await tx
				.update(importJobReplays)
				.set({
					status: result.status,
					errorCode: result.status === 'FAILED' ? result.error.code : null,
					errorMessage: result.status === 'FAILED' ? result.error.message : null,
					processedAt,
				})
				.where(
					and(
						eq(importJobReplays.jobId, jobId),
						eq(importJobReplays.position, position),
						eq(importJobReplays.status, 'PENDING')
					)
				)
				.returning({ position: importJobReplays.position });
			if (recorded.length) {
				await tx
					.update(importJobs)
					.set({ processed: sql`${importJobs.processed} + 1`, ...counter })
					.where(eq(importJobs.id, jobId));
			}
		});
	}

	/** The number of rounds (or replays) a job imports, once it is known. */
	async setJobTotal(jobId: string, total: number) {
		await this.db.update(importJobs).set({ total }).where(eq(importJobs.id, jobId));
	}

	/** Counts one round of a tournament import as done. */
	async countRound(jobId: string, outcome: 'IMPORTED' | 'SKIPPED' | 'FAILED') {
		const counter = {
			IMPORTED: { imported: sql`${importJobs.imported} + 1` },
			SKIPPED: { skipped: sql`${importJobs.skipped} + 1` },
			FAILED: { failed: sql`${importJobs.failed} + 1` },
		}[outcome];
		await this.db
			.update(importJobs)
			.set({ processed: sql`${importJobs.processed} + 1`, ...counter })
			.where(eq(importJobs.id, jobId));
	}

	/** The user's teams with their members' species, for matching replays to the team played. */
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

	/** Base species id of every species, e.g. "urshifurapidstrike" → "urshifu". */
	async findBaseSpecies() {
		const rows = await this.db
			.select({ id: species.id, baseSpecies: species.baseSpecies })
			.from(species);
		return new Map(rows.map((row) => [row.id, toId(row.baseSpecies)]));
	}

	async findShowdownNames(userId: string) {
		const rows = await this.db
			.select({ handle: playerAliases.handle })
			.from(playerAliases)
			.where(and(eq(playerAliases.userId, userId), eq(playerAliases.platform, 'SHOWDOWN')));
		return rows.map((row) => row.handle);
	}

	findFormats() {
		return this.db
			.select({ id: formats.id, showdownIds: formats.showdownIds })
			.from(formats)
			.where(eq(formats.isActive, true));
	}

	async isReplayImported(userId: string, replayId: string) {
		const [row] = await this.db
			.select({ id: games.id })
			.from(games)
			.where(and(eq(games.userId, userId), eq(games.replayId, replayId)))
			.limit(1);
		return Boolean(row);
	}

	async findReplay(replayId: string): Promise<ReplayRecord | null> {
		const [replay] = await this.db.select().from(replays).where(eq(replays.id, replayId)).limit(1);
		return replay ?? null;
	}

	async saveReplay(replay: typeof replays.$inferInsert) {
		await this.db.insert(replays).values(replay).onConflictDoNothing();
	}

	async updateParsedReplay(replayId: string, parsed: Pick<ReplayRecord, 'raw' | 'parserVersion'>) {
		await this.db.update(replays).set(parsed).where(eq(replays.id, replayId));
	}

	/**
	 * Files a game under the user's match in one transaction: Bo3 games join the match of their set,
	 * anything else starts a new match with the opponent's team preview. The match result and date
	 * follow the games, and the change is stored as an IMPORT revision. From a team file, a new match
	 * and its games are as the file has them, since the user may have changed what the replays say; a
	 * match the user has already keeps what it says and only gets the games it lacks.
	 */
	async saveGame({ userId, teamId, formatId, replayId, game, notes = null }: ISaveGameInput) {
		const filed = notes?.filed ?? null;
		await this.db.transaction(async (tx) => {
			const known = await this.findKnownSpecies(tx, [
				...game.opponentSix,
				...game.selfPicks.map((pick) => pick.name),
				...game.opponentPicks.map((pick) => pick.name),
				...(notes?.opponentTeam ?? []).map((set) => set.speciesId),
				...(filed ? speciesOfFiled(filed.match) : []),
			]);
			const existingMatchId = game.setId ? await this.findSetMatch(tx, userId, game.setId) : null;
			const matchId =
				existingMatchId ??
				(await this.createMatch(tx, { userId, teamId, formatId, game, notes, known }));
			await this.fillOpponentSheet(tx, matchId, game.opponentSheet);

			const [gameRow] = await tx
				.insert(games)
				.values({
					matchId,
					userId,
					gameNumber: await this.gameNumberFor(tx, matchId, filed?.game ?? null, game.gameNumber),
					result: filed?.game?.result ?? game.result,
					replayId,
					playedAt: toDate(filed?.game?.playedAt) ?? game.playedAt,
					videoUrl: filed?.game?.videoUrl,
					reviewedAt: toDate(filed?.game?.reviewedAt),
				})
				.returning({ id: games.id });
			if (!gameRow) {
				throw new Error('Game insert returned no row');
			}
			const picks = [
				...toPickRows(gameRow.id, 'SELF', picksOr(filed?.game?.picks, game.selfPicks), known),
				...toPickRows(
					gameRow.id,
					'OPPONENT',
					picksOr(filed?.game?.opponentPicks, game.opponentPicks),
					known
				),
			];
			if (picks.length) {
				await tx.insert(gamePicks).values(picks);
			}
			if (notes) {
				await this.fileNotes(tx, { userId, formatId, matchId, gameId: gameRow.id }, notes);
			}
			if (filed?.match.plannedOpponentIds.length) {
				await tx
					.update(plannedOpponents)
					.set({ sourceMatchId: matchId })
					.where(
						and(
							eq(plannedOpponents.userId, userId),
							inArray(plannedOpponents.id, filed.match.plannedOpponentIds),
							isNull(plannedOpponents.sourceMatchId)
						)
					);
			}

			const matchGames = await tx
				.select({ result: games.result, playedAt: games.playedAt })
				.from(games)
				.where(eq(games.matchId, matchId))
				.orderBy(asc(games.gameNumber));
			const firstPlayed = matchGames
				.map((row) => row.playedAt)
				.filter((date): date is Date => date !== null)
				.reduce((earliest, date) => (date < earliest ? date : earliest), game.playedAt);
			const [stored] = await tx
				.select({ bestOf: matches.bestOf })
				.from(matches)
				.where(eq(matches.id, matchId));
			await tx
				.update(matches)
				.set({
					result: deriveMatchResult(
						stored?.bestOf ?? game.bestOf,
						matchGames.map((row) => row.result)
					),
					// A team file says when its match was played.
					...(filed ? {} : { playedAt: firstPlayed }),
					...(existingMatchId ? { version: sql`${matches.version} + 1` } : {}),
				})
				.where(eq(matches.id, matchId));
			// Tag it with the archetypes its opponent fits: a later game may show a Mega or a sheet.
			await retagMatches(tx, { matchIds: [matchId] });
			await recordMatchRevision(tx, { matchId, source: 'IMPORT' });
		});
	}

	/**
	 * Files the notes an import brings where the game and its match have none yet: notes, the
	 * match's title, the opponent's sets, and its tags by name as tags given by hand (shown or taken
	 * off; new names become tags of their own).
	 */
	private async fileNotes(
		tx: DatabaseExecutor,
		{
			userId,
			formatId,
			matchId,
			gameId,
		}: { userId: string; formatId: string; matchId: string; gameId: string },
		{ game, match, tags, hiddenTags, roundLabel, opponentTeam }: IImportedNotes
	) {
		if (game) {
			await tx
				.update(games)
				.set({ notes: game })
				.where(and(eq(games.id, gameId), eq(games.notes, '')));
		}
		if (match) {
			await tx
				.update(matches)
				.set({ notes: match })
				.where(and(eq(matches.id, matchId), eq(matches.notes, '')));
		}
		if (roundLabel) {
			await tx
				.update(matches)
				.set({ roundLabel })
				.where(and(eq(matches.id, matchId), isNull(matches.roundLabel)));
		}
		for (const [names, hidden] of [
			[tags, false],
			[hiddenTags, true],
		] as const) {
			// eslint-disable-next-line no-await-in-loop -- shown tags, then those taken off
			const archetypeIds = await findOrCreateTags(tx, { userId, formatId }, names);
			if (archetypeIds.length) {
				// eslint-disable-next-line no-await-in-loop -- inside the game's transaction
				await tx
					.insert(matchArchetypes)
					.values(
						archetypeIds.map((archetypeId) => ({
							matchId,
							archetypeId,
							assignedBy: 'USER' as const,
							hidden,
						}))
					)
					.onConflictDoNothing();
			}
		}
		if (opponentTeam.length) {
			await this.fillOpponentSets(tx, matchId, opponentTeam);
		}
	}

	/** Gives the Pokémon of the opponent's six what the sets say and their notes do not. */
	private async fillOpponentSets(tx: DatabaseExecutor, matchId: string, sets: IImportedSet[]) {
		const members = await tx
			.select({
				slot: opponentTeamMembers.slot,
				speciesId: opponentTeamMembers.speciesId,
				item: opponentTeamMembers.item,
				ability: opponentTeamMembers.ability,
				nature: opponentTeamMembers.nature,
				evs: opponentTeamMembers.evs,
				moves: opponentTeamMembers.moves,
			})
			.from(opponentTeamMembers)
			.where(eq(opponentTeamMembers.matchId, matchId));
		for (const member of members) {
			const set = sets.find((candidate) => candidate.speciesId === member.speciesId);
			if (set) {
				const next = {
					item: member.item ?? set.item,
					ability: member.ability ?? set.ability,
					nature: member.nature ?? set.nature,
					evs: member.evs ?? set.evs ?? null,
					moves: member.moves.length ? member.moves : set.moves,
				};
				// eslint-disable-next-line no-await-in-loop -- at most six rows, inside the transaction
				await tx
					.update(opponentTeamMembers)
					.set(next)
					.where(
						and(eq(opponentTeamMembers.matchId, matchId), eq(opponentTeamMembers.slot, member.slot))
					);
			}
		}
	}

	/**
	 * Fills the opponent's sets of the Showdown matches imported before open team sheets were stored,
	 * from their replays' sheets, where the notes say nothing yet. A match it fills gets an IMPORT
	 * revision and is tagged again. Returns how many matches and Pokémon it filled.
	 */
	async fillOpenTeamSheets() {
		const candidates = await this.db
			.selectDistinct({ matchId: matches.id })
			.from(matches)
			.innerJoin(games, eq(games.matchId, matches.id))
			.innerJoin(replays, eq(replays.id, games.replayId))
			.where(and(eq(matches.source, 'SHOWDOWN'), sql`${replays.log} like '%|showteam|%'`));
		let filledMatches = 0;
		let filledPokemon = 0;
		for (const { matchId } of candidates) {
			// eslint-disable-next-line no-await-in-loop -- one transaction per match, one after another
			const filled = await this.db.transaction(async (tx) => {
				const sheet = await this.findOpponentSheet(tx, matchId);
				const count = await this.fillOpponentSheet(tx, matchId, sheet);
				if (count) {
					await tx
						.update(matches)
						.set({ version: sql`${matches.version} + 1` })
						.where(eq(matches.id, matchId));
					await retagMatches(tx, { matchIds: [matchId] });
					await recordMatchRevision(tx, { matchId, source: 'IMPORT' });
				}
				return count;
			});
			filledMatches += filled ? 1 : 0;
			filledPokemon += filled;
		}
		return { matches: filledMatches, pokemon: filledPokemon };
	}

	/**
	 * The opponent's open team sheet in the first of the match's replays that has one: the side that
	 * is not one of the user's Showdown names, or else the one with the opponent's name.
	 */
	private async findOpponentSheet(tx: DatabaseExecutor, matchId: string) {
		const [match] = await tx
			.select({ userId: matches.userId, opponentName: matches.opponentName })
			.from(matches)
			.where(eq(matches.id, matchId));
		if (!match) {
			return [];
		}
		const names = new Set(
			(
				await tx
					.select({ handle: playerAliases.handle })
					.from(playerAliases)
					.where(
						and(eq(playerAliases.userId, match.userId), eq(playerAliases.platform, 'SHOWDOWN'))
					)
			).map((row) => toId(row.handle))
		);
		const replayRows = await tx
			.select({
				log: replays.log,
				p1: sql<string>`${replays.raw}->>'p1'`,
				p2: sql<string>`${replays.raw}->>'p2'`,
			})
			.from(games)
			.innerJoin(replays, eq(replays.id, games.replayId))
			.where(eq(games.matchId, matchId))
			.orderBy(asc(games.gameNumber));
		const opponent = toId(match.opponentName);
		const sheets = replayRows.map(({ log, p1, p2 }) => {
			let side: 'p1' | 'p2' | null = null;
			if (names.has(toId(p1)) || toId(p2) === opponent) {
				side = 'p2';
			} else if (names.has(toId(p2)) || toId(p1) === opponent) {
				side = 'p1';
			}
			return side ? (parseShowteams(log)[side] ?? []) : [];
		});
		return sheets.find((sheet) => sheet.length) ?? [];
	}

	/**
	 * Stores what the opponent's open team sheet says of their six (item, ability, nature, moves) in
	 * the dex's names, where the notes say nothing yet: a set the user wrote stays as it is.
	 * Returns how many Pokémon it filled.
	 */
	private async fillOpponentSheet(tx: DatabaseExecutor, matchId: string, sheet: IShowteamSet[]) {
		if (!sheet.length) {
			return 0;
		}
		const members = await tx
			.select({
				slot: opponentTeamMembers.slot,
				speciesId: opponentTeamMembers.speciesId,
				item: opponentTeamMembers.item,
				ability: opponentTeamMembers.ability,
				nature: opponentTeamMembers.nature,
				moves: opponentTeamMembers.moves,
			})
			.from(opponentTeamMembers)
			.where(eq(opponentTeamMembers.matchId, matchId));
		if (!members.length) {
			return 0;
		}
		const names = await findSheetNames(tx, {
			itemIds: sheet.flatMap((set) => (set.item ? [toId(set.item)] : [])),
			moveIds: sheet.flatMap((set) => set.moves.map(toId)),
			speciesIds: [
				...members.map((member) => member.speciesId),
				...sheet.map((set) => toId(set.species)),
			],
		});
		const filled = fillOpponentSets(members, sheet, names).members.filter(
			(member, index) => member !== members[index]
		);
		for (const { slot, item, ability, nature, moves } of filled) {
			// eslint-disable-next-line no-await-in-loop -- at most six rows, inside the caller's transaction
			await tx
				.update(opponentTeamMembers)
				.set({ item, ability, nature, moves })
				.where(and(eq(opponentTeamMembers.matchId, matchId), eq(opponentTeamMembers.slot, slot)));
		}
		return filled.length;
	}

	private async findKnownSpecies(tx: DatabaseExecutor, names: string[]) {
		const ids = [...new Set(names.map(toId))];
		const rows = ids.length
			? await tx.select({ id: species.id }).from(species).where(inArray(species.id, ids))
			: [];
		return new Set(rows.map((row) => row.id));
	}

	private async findSetMatch(tx: DatabaseExecutor, userId: string, setId: string) {
		const [row] = await tx
			.select({ matchId: games.matchId })
			.from(games)
			.innerJoin(replays, eq(games.replayId, replays.id))
			.where(and(eq(games.userId, userId), eq(replays.bestOfSetId, setId)))
			.limit(1);
		return row?.matchId ?? null;
	}

	/** The number a team file has for the game unless the match has it already, or the replay's. */
	private async gameNumberFor(
		tx: DatabaseExecutor,
		matchId: string,
		filed: IFiledGame | null,
		fromReplay: number
	) {
		if (!filed) {
			return fromReplay;
		}
		const [taken] = await tx
			.select({ id: games.id })
			.from(games)
			.where(and(eq(games.matchId, matchId), eq(games.gameNumber, filed.gameNumber)));
		return taken ? fromReplay : filed.gameNumber;
	}

	/** Starts a match for the game: as its replay shows it, or as a team file has it. */
	private async createMatch(
		tx: DatabaseExecutor,
		{
			userId,
			teamId,
			formatId,
			game,
			notes,
			known,
		}: Omit<ISaveGameInput, 'replayId'> & { known: Set<string> }
	) {
		const filed = notes?.filed?.match;
		const [match] = await tx
			.insert(matches)
			.values({
				userId,
				teamId,
				formatId,
				source: 'SHOWDOWN',
				opponentName: filed?.opponentName ?? (game.opponentName.slice(0, 100) || 'Unknown'),
				bestOf: filed?.bestOf ?? game.bestOf,
				playedAt: toDate(filed?.playedAt) ?? game.playedAt,
				filedByUser: filed?.filedByUser,
			})
			.returning({ id: matches.id });
		if (!match) {
			throw new Error('Match insert returned no row');
		}
		const sets = new Map(
			(filed ? (notes?.opponentTeam ?? []) : []).map((set) => [set.speciesId, set])
		);
		const six = [...new Set(sets.size ? sets.keys() : game.opponentSix.map(toId))].filter((id) =>
			known.has(id)
		);
		if (six.length) {
			await tx.insert(opponentTeamMembers).values(
				six.map((speciesId, index) => ({
					...sets.get(speciesId),
					matchId: match.id,
					slot: index + 1,
					speciesId,
				}))
			);
		}
		if (filed) {
			await this.addGamesWithoutReplay(tx, { userId, matchId: match.id, known }, filed);
		}
		return match.id;
	}

	/** Stores the games a team file has in a match that no replay brings: those added by hand. */
	private async addGamesWithoutReplay(
		tx: DatabaseExecutor,
		{ userId, matchId, known }: { userId: string; matchId: string; known: Set<string> },
		filed: IFiledMatch
	) {
		for (const game of filed.games.filter(({ url }) => url === null)) {
			// eslint-disable-next-line no-await-in-loop -- at most two games, inside the transaction
			const [stored] = await tx
				.insert(games)
				.values({
					matchId,
					userId,
					gameNumber: game.gameNumber,
					result: game.result,
					playedAt: toDate(game.playedAt),
					notes: game.notes,
					videoUrl: game.videoUrl,
					reviewedAt: toDate(game.reviewedAt),
				})
				.returning({ id: games.id });
			const picks = stored
				? [
						...toPickRows(stored.id, 'SELF', picksOr(game.picks, []), known),
						...toPickRows(stored.id, 'OPPONENT', picksOr(game.opponentPicks, []), known),
					]
				: [];
			if (picks.length) {
				// eslint-disable-next-line no-await-in-loop -- the game's id comes first
				await tx.insert(gamePicks).values(picks);
			}
		}
	}
}
