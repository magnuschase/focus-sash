import { Inject, Injectable } from '@nestjs/common';
import {
	VALIDATION_LOCATION,
	type CreateMatch,
	type DeleteMatches,
	type DeleteMatchesResult,
	type GamesQuery,
	type KeepMatches,
	type KeepMatchesResult,
	type Match,
	type MatchDetail,
	type MatchesQuery,
	type GameReview,
	type MatchNotes,
	type ResolveSourceProposal,
	type ReviewGame,
	type MatchPage,
	type MatchRevision,
	type MatchTag,
	type MoveMatches,
	type MoveMatchesResult,
	type PlayedGamePage,
	type RestoreRevision,
	type SetMatchTags,
	type SortMatchesResult,
	type UpdateMatch,
} from '@focus-sash/contracts';
import {
	fillOpponentSets,
	parseShowteams,
	teamPreviewSpeciesId,
	toId,
} from '@focus-sash/integrations';
import { CLOCK } from '../../common/clock/clock.provider';
import type { IClock } from '../../common/clock/Clock.interface';
import { BadRequestError } from '../../common/errors/BadRequestError';
import { ConflictError } from '../../common/errors/ConflictError';
import { NotFoundError } from '../../common/errors/NotFoundError';
import { createBattleNameLookup } from '../../common/showdown/createBattleNameLookup';
import { pickPlayerName } from '../../common/showdown/pickPlayerName';
import { playerMovesOf } from '../../common/showdown/playerMovesOf';
import { describeRevisionChanges } from './describeRevisionChanges';
import { describeSourceChanges } from './describeSourceChanges';
import { findGameOrderProblem } from './findGameOrderProblem';
import { findOffPasteMoves, type IOffPasteMoveRecord } from './findOffPasteMoves';
import { findPickProblems } from './findPickProblems';
import { findSetProblem } from './findSetProblem';
import {
	toMatchDetailResponse,
	toMatchResponse,
	toPlayedGameResponse,
	type IMatchesLookups,
} from './matches.mapper';
import { MATCHES_REPOSITORY } from './matches.tokens';
import type {
	IGameRecord,
	IMatchesRepository,
	IOpponentMemberRecord,
	IPickRecord,
	IImportedMatchDetails,
	MatchRecord,
} from './MatchesRepository.interface';
import { OUTSIDE_FITS, TeamFitsService, withFit } from './team-fits.service';
import type { ITeamFit } from './teamFitOf';

/** Ids of the games where the user's side used the move, or a move that is not in the paste. */
const withMoves = (
	moves: Map<string, { tallies: Array<{ move: string }>; offPaste: IOffPasteMoveRecord[] }>,
	{ move, offPaste }: Pick<GamesQuery, 'move' | 'offPaste'>
) =>
	[...moves]
		.filter(
			([, game]) =>
				(!move || game.tallies.some((tally) => toId(tally.move) === toId(move))) &&
				(!offPaste || game.offPaste.length > 0)
		)
		.map(([gameId]) => gameId);

/** Every Pokémon the notes name: the opponent's six and both sides' picks. */
const speciesOf = ({ opponentTeam, games }: Pick<MatchNotes, 'games' | 'opponentTeam'>) => [
	...opponentTeam.map((member) => member.speciesId),
	...games.flatMap((game) => [...game.picks, ...game.opponentPicks].map((pick) => pick.speciesId)),
];

const staleVersion = () =>
	new ConflictError(
		'The match was changed since you opened it: reload it and make your edit again.',
		'STALE_VERSION'
	);

@Injectable()
export class MatchesService {
	constructor(
		@Inject(MATCHES_REPOSITORY) private readonly matchesRepository: IMatchesRepository,
		private readonly teamFits: TeamFitsService,
		@Inject(CLOCK) private readonly clock: IClock
	) {}

	/** Marks one of the user's games as gone through now, or takes the mark off. */
	async reviewGame(userId: string, gameId: string, { reviewed }: ReviewGame): Promise<GameReview> {
		const reviewedAt = reviewed ? this.clock.now() : null;
		if (!(await this.matchesRepository.setReviewedAt(userId, gameId, reviewedAt))) {
			throw new NotFoundError('Game not found', 'GAME_NOT_FOUND');
		}
		return { reviewedAt: reviewedAt?.toISOString() ?? null };
	}

	/**
	 * The matches of a team (of every team without one) from every source, newest first, with their
	 * games and picks.
	 */
	async list(userId: string, query: MatchesQuery): Promise<MatchPage> {
		if (query.teamId) {
			await this.assertOwnTeam(userId, query.teamId);
		}
		const fits = await this.teamFits.fits(userId, query.teamId);
		// Without a fit asked for, the matches outside their team are left out.
		const { items, total } = await this.matchesRepository.findMatchPage(
			userId,
			query,
			query.fit?.length
				? { matchIds: withFit(fits, query.fit) }
				: { excludeMatchIds: withFit(fits, OUTSIDE_FITS) }
		);
		return {
			items: await this.present(userId, items, fits),
			page: query.page,
			pageSize: query.pageSize,
			total,
		};
	}

	/**
	 * Notes a match by hand, e.g. at a Pokémon Champions tournament. Business rules: the team must be
	 * the user's and in use; the picks must be valid (rule 1, `INVALID_PICKS`) and the games must make
	 * a set (rule 2, `INVALID_GAMES`, `SET_ALREADY_DECIDED`). The match starts its revision history.
	 */
	async create(userId: string, { teamId, ...notes }: CreateMatch): Promise<Match> {
		const team = await this.matchesRepository.findTeam(userId, teamId);
		if (!team) {
			throw new NotFoundError('Team not found', 'TEAM_NOT_FOUND');
		}
		if (team.archivedAt) {
			throw new ConflictError('Restore the team before adding games to it.', 'TEAM_ARCHIVED');
		}
		await this.assertValidNotes(notes, teamId);
		const matchId = await this.matchesRepository.createMatch(
			{ userId, teamId, formatId: team.formatId, notes },
			userId
		);
		const [match] = matchId
			? await this.present(userId, await this.matchesRepository.findMatches([matchId]), new Map())
			: [];
		if (!match) {
			throw new NotFoundError('Match not found', 'MATCH_NOT_FOUND');
		}
		return match;
	}

	/**
	 * Stores a match brought from a team file into one of the user's teams: checked as a note by
	 * hand is (rules 1 and 2, known Pokémon), keeping its source, round, tags and game times, with an
	 * IMPORT revision. Null when the user has it already: the same Limitless round, or a match of the
	 * same source against the same opponent at the same moment.
	 */
	async importMatch(
		userId: string,
		team: { id: string; formatId: string },
		notes: MatchNotes,
		details: IImportedMatchDetails
	): Promise<string | null> {
		const playedAt = new Date(notes.playedAt);
		const known = await this.matchesRepository.hasMatch(userId, team.id, {
			source: details.source,
			opponentName: notes.opponentName,
			playedAt,
		});
		if (known) {
			return null;
		}
		await this.assertValidNotes(notes, team.id);
		return this.matchesRepository.createMatch(
			{ userId, teamId: team.id, formatId: team.formatId, notes, imported: details },
			null
		);
	}

	/**
	 * What keeps matches of a team file played on Showdown from being stored as the file has them, in
	 * the same order: an unknown Pokémon or picks that break rule 1; null for those that can be. The
	 * user's picks may be of a six the team no longer has.
	 */
	async findImportProblems(
		played: Array<Pick<MatchNotes, 'games' | 'opponentTeam'>>
	): Promise<Array<string | null>> {
		const [known, baseSpecies] = await Promise.all([
			this.matchesRepository.findSpecies([...new Set(played.flatMap(speciesOf))]),
			this.matchesRepository.findBaseSpecies(),
		]);
		const names = new Map(known.map((record) => [record.id, record.name]));
		return played.map((notes) => {
			const unknown = speciesOf(notes).find((speciesId) => !names.has(speciesId));
			if (unknown) {
				return `Unknown Pokémon: ${unknown}`;
			}
			const [problem] = findPickProblems(notes, {
				teamSpecies: notes.games.flatMap((game) => game.picks.map((pick) => pick.speciesId)),
				baseOf: (speciesId) => baseSpecies.get(speciesId) ?? speciesId,
				nameOf: (speciesId) => names.get(speciesId) ?? speciesId,
			});
			return problem?.message ?? null;
		});
	}

	/** One of the user's matches with all of its notes, e.g. to edit it. */
	async get(userId: string, matchId: string): Promise<MatchDetail> {
		const [own] = await this.matchesRepository.findOwnMatches(userId, [matchId]);
		const [record] = own ? await this.matchesRepository.findMatches([matchId]) : [];
		if (!record) {
			throw new NotFoundError('Match not found', 'MATCH_NOT_FOUND');
		}
		const [matchGames, opponentTeam, fits] = await Promise.all([
			this.matchesRepository.findGamesOfMatches([matchId]),
			this.matchesRepository.findOpponentTeam(matchId),
			this.teamFits.fits(userId, record.teamId),
		]);
		const lookups = await this.lookups(userId, matchGames, [matchId], fits, new Map(), [
			...opponentTeam.map((member) => member.speciesId),
		]);
		const { members, filled } = await this.withOpenTeamSheet(userId, opponentTeam, matchGames);
		const sourceProposal = await this.describeProposal(record);
		return toMatchDetailResponse(record, matchGames, members, lookups, filled, sourceProposal);
	}

	/**
	 * Business rule 3: a Limitless round the user changed keeps their version when Limitless says
	 * something else later. They take Limitless's version (a SYNC revision) or keep theirs, after
	 * which the same proposal is not made again.
	 */
	async resolveSourceProposal(
		userId: string,
		matchId: string,
		{ take }: ResolveSourceProposal
	): Promise<MatchDetail> {
		const [own] = await this.matchesRepository.findOwnMatches(userId, [matchId]);
		const [record] = own ? await this.matchesRepository.findMatches([matchId]) : [];
		if (!record) {
			throw new NotFoundError('Match not found', 'MATCH_NOT_FOUND');
		}
		if (!record.sourceProposal) {
			throw new ConflictError(
				'Its source says nothing new about this match.',
				'NO_SOURCE_PROPOSAL'
			);
		}
		await (take
			? this.matchesRepository.takeSourceProposal(matchId, record.sourceProposal, userId)
			: this.matchesRepository.keepOwnVersion(matchId, record.sourceProposal));
		return this.get(userId, matchId);
	}

	/** What taking the source's proposal would change, in words; null without one. */
	private async describeProposal(record: MatchRecord) {
		if (!record.sourceProposal) {
			return null;
		}
		const current = await this.matchesRepository.findSourceState(record.id);
		if (!current) {
			return null;
		}
		const names = new Map(
			(
				await this.matchesRepository.findSpecies([
					...current.opponentTeam.map((member) => member.speciesId),
					...record.sourceProposal.opponentTeam.map((member) => member.speciesId),
				])
			).map((species) => [species.id, species.name])
		);
		const changes = describeSourceChanges(
			current,
			record.sourceProposal,
			(speciesId) => names.get(speciesId) ?? speciesId
		);
		return changes.length ? { changes } : null;
	}

	/**
	 * The opponent's six with what an open team sheet in one of the match's replays adds to the notes,
	 * so editing an imported match starts from the sets the replay showed.
	 */
	private async withOpenTeamSheet(
		userId: string,
		opponentTeam: IOpponentMemberRecord[],
		matchGames: IGameRecord[]
	) {
		const replayGames = matchGames.flatMap((game) =>
			game.replay ? [{ game, replay: game.replay }] : []
		);
		if (!replayGames.length || !opponentTeam.length) {
			return { members: opponentTeam, filled: false };
		}
		const [logs, showdownNames] = await Promise.all([
			this.matchesRepository.findReplayLogs(replayGames.map(({ replay }) => replay.id)),
			this.matchesRepository.findShowdownNames(userId),
		]);
		const sheets = replayGames.map(({ game, replay }) => {
			const player = pickPlayerName(replay.raw, game.opponentName, showdownNames);
			const side = player === replay.raw.p1 ? 'p2' : 'p1';
			return player === null ? [] : (parseShowteams(logs.get(replay.id) ?? '')[side] ?? []);
		});
		const sheet = sheets.find((sets) => sets.length) ?? [];
		if (!sheet.length) {
			return { members: opponentTeam, filled: false };
		}
		const [names, baseSpecies] = await Promise.all([
			this.matchesRepository.findSheetNames(
				sheet.flatMap((set) => (set.item ? [toId(set.item)] : [])),
				sheet.flatMap((set) => set.moves.map(toId)),
				opponentTeam.map((member) => member.speciesId)
			),
			this.matchesRepository.findBaseSpecies(),
		]);
		return fillOpponentSets(opponentTeam, sheet, {
			...names,
			baseOf: (speciesId) => baseSpecies.get(speciesId) ?? speciesId,
		});
	}

	/**
	 * Replaces a match's notes, imported ones too; every edit is a revision (business rule 3).
	 * Business rules: the edit must start from the match's current version (rule 4,
	 * `STALE_VERSION`), its games keep their order (`INVALID_GAMES`), and rules 1 and 2 hold. The
	 * user's picks may keep Pokémon the match already had, e.g. from a replay of an older six.
	 */
	async update(userId: string, matchId: string, edit: UpdateMatch): Promise<MatchDetail> {
		const [own] = await this.matchesRepository.findOwnMatches(userId, [matchId]);
		if (!own) {
			throw new NotFoundError('Match not found', 'MATCH_NOT_FOUND');
		}
		if (own.version !== edit.version) {
			throw staleVersion();
		}
		const stored = await this.matchesRepository.findGamesOfMatches([matchId]);
		const orderProblem = findGameOrderProblem(
			stored.map((game) => game.id),
			edit.games.map((game) => game.id)
		);
		if (orderProblem) {
			throw new BadRequestError(orderProblem, 'INVALID_GAMES', [
				{ location: VALIDATION_LOCATION.Body, field: 'games', message: orderProblem },
			]);
		}
		const storedPicks = await this.matchesRepository.findPicks(stored.map((game) => game.id));
		await this.assertValidNotes(
			edit,
			own.teamId,
			storedPicks.filter((pick) => pick.side === 'SELF').map((pick) => pick.speciesId)
		);
		if (!(await this.matchesRepository.updateMatch(matchId, userId, edit))) {
			throw staleVersion();
		}
		return this.get(userId, matchId);
	}

	/** A match's history, newest first, each version with what it changed from the one before. */
	async revisions(userId: string, matchId: string): Promise<MatchRevision[]> {
		const [own] = await this.matchesRepository.findOwnMatches(userId, [matchId]);
		if (!own) {
			throw new NotFoundError('Match not found', 'MATCH_NOT_FOUND');
		}
		const rows = await this.matchesRepository.findRevisions(matchId);
		const speciesIds = rows.flatMap(({ snapshot }) =>
			snapshot.opponentTeam.map((member) => member.speciesId)
		);
		const names = new Map(
			(await this.matchesRepository.findSpecies(speciesIds)).map((record) => [
				record.id,
				record.name,
			])
		);
		return rows
			.map((row, index) => ({
				revision: row.revision,
				source: row.source,
				createdAt: row.createdAt.toISOString(),
				changes: describeRevisionChanges(
					rows[index - 1]?.snapshot ?? null,
					row.snapshot,
					(speciesId) => names.get(speciesId) ?? speciesId
				),
			}))
			.reverse();
	}

	/**
	 * Brings back an older version of a match (business rule 3): its notes, opponent team, games with
	 * their replays and picks, stored as a new revision, so nothing is lost. Made from the current
	 * version (`STALE_VERSION` otherwise); the match stays in its team.
	 */
	async restore(
		userId: string,
		matchId: string,
		revision: number,
		{ version }: RestoreRevision
	): Promise<MatchDetail> {
		const [own] = await this.matchesRepository.findOwnMatches(userId, [matchId]);
		if (!own) {
			throw new NotFoundError('Match not found', 'MATCH_NOT_FOUND');
		}
		if (own.version !== version) {
			throw staleVersion();
		}
		if (revision === own.version) {
			throw new ConflictError('That is the current version of the match.', 'ALREADY_CURRENT');
		}
		const stored = (await this.matchesRepository.findRevisions(matchId)).find(
			(row) => row.revision === revision
		);
		if (!stored) {
			throw new NotFoundError('Revision not found', 'REVISION_NOT_FOUND');
		}
		const taken = await this.matchesRepository.findReplaysInOtherMatches(
			userId,
			matchId,
			stored.snapshot.games.flatMap((game) => (game.replayId ? [game.replayId] : []))
		);
		if (taken.length) {
			throw new ConflictError(
				'A replay of that version is in another match now, so it cannot come back.',
				'REPLAY_IN_ANOTHER_MATCH'
			);
		}
		if (!(await this.matchesRepository.restoreMatch(matchId, userId, stored.snapshot, version))) {
			throw staleVersion();
		}
		return this.get(userId, matchId);
	}

	/**
	 * Tags a match by hand: these archetypes and these names, and no others; a name no archetype of
	 * the format has becomes a new tag given by hand only. Business rule 7: automatic tagging never
	 * undoes it, so a tag taken off stays off.
	 */
	async setTags(
		userId: string,
		matchId: string,
		{ archetypeIds, names }: SetMatchTags
	): Promise<MatchTag[]> {
		const [own] = await this.matchesRepository.findOwnMatches(userId, [matchId]);
		if (!own) {
			throw new NotFoundError('Match not found', 'MATCH_NOT_FOUND');
		}
		const taggable = new Set(
			await this.matchesRepository.findTaggableArchetypes(userId, own.formatId)
		);
		const unknown = archetypeIds.filter((archetypeId) => !taggable.has(archetypeId));
		if (unknown.length) {
			throw new BadRequestError(
				'Not an archetype of this format',
				'UNKNOWN_ARCHETYPE',
				unknown.map((archetypeId) => ({
					location: VALIDATION_LOCATION.Body,
					field: `archetypeIds.${archetypeIds.indexOf(archetypeId)}`,
					message: 'Not an archetype of this format',
				}))
			);
		}
		const uniqueNames = names.filter(
			(name, index) =>
				names.findIndex((other) => other.toLowerCase() === name.toLowerCase()) === index
		);
		await this.matchesRepository.setTags(
			{ id: matchId, userId, formatId: own.formatId },
			[...new Set(archetypeIds)],
			uniqueNames
		);
		return (await this.matchesRepository.findTags([matchId])).get(matchId) ?? [];
	}

	/** The team's games from every source, newest first. */
	async listGames(userId: string, query: GamesQuery): Promise<PlayedGamePage> {
		await this.assertOwnTeam(userId, query.teamId);
		const fits = await this.teamFits.fits(userId, query.teamId);
		const byMoves = Boolean(query.move) || query.offPaste === true;
		// Filtering by moves reads every replay of the team; otherwise only the page's.
		const teamMoves = byMoves ? await this.gameMoves(userId, query.teamId) : null;
		const { items, total } = await this.matchesRepository.findGamePage(userId, query, {
			gameIds: teamMoves ? withMoves(teamMoves, query) : undefined,
			excludeMatchIds: withFit(fits, OUTSIDE_FITS),
		});
		const moves =
			teamMoves ??
			(await this.gameMoves(
				userId,
				query.teamId,
				items.map((game) => game.id)
			));
		const lookups = await this.lookups(
			userId,
			items,
			[...new Set(items.map((g) => g.matchId))],
			fits,
			moves
		);
		return {
			items: items.map((game) => toPlayedGameResponse(game, lookups)),
			page: query.page,
			pageSize: query.pageSize,
			total,
		};
	}

	/** Deletes those of the matches that are the user's, with everything that hangs off them. */
	async delete(userId: string, { matchIds }: DeleteMatches): Promise<DeleteMatchesResult> {
		const own = await this.matchesRepository.findOwnMatches(userId, matchIds);
		if (own.length) {
			await this.matchesRepository.deleteMatches(own.map((match) => match.id));
		}
		return { deleted: own.length };
	}

	async deleteOne(userId: string, matchId: string) {
		const { deleted } = await this.delete(userId, { matchIds: [matchId] });
		if (!deleted) {
			throw new NotFoundError('Match not found', 'MATCH_NOT_FOUND');
		}
	}

	/**
	 * Deletes one game, e.g. one that came from a wrong import. Business rule: the games left in a
	 * Bo3 set keep consecutive numbers and the set's result follows them; a match without games goes.
	 */
	async deleteGame(userId: string, gameId: string) {
		const game = await this.matchesRepository.findOwnGame(userId, gameId);
		if (!game) {
			throw new NotFoundError('Game not found', 'GAME_NOT_FOUND');
		}
		return this.matchesRepository.deleteGame(game.id, game.matchId, userId);
	}

	/**
	 * Business rules: the team must be the user's, in use and in the matches' format. Every move is
	 * stored as a revision of the match.
	 */
	async move(userId: string, { matchIds, teamId }: MoveMatches): Promise<MoveMatchesResult> {
		const team = await this.matchesRepository.findTeam(userId, teamId);
		if (!team) {
			throw new NotFoundError('Team not found', 'TEAM_NOT_FOUND');
		}
		if (team.archivedAt) {
			throw new ConflictError('Restore the team before moving games into it.', 'TEAM_ARCHIVED');
		}
		const own = await this.matchesRepository.findOwnMatches(userId, matchIds);
		if (own.some((match) => match.formatId !== team.formatId)) {
			throw new ConflictError(
				'The team is for another format than some of these matches.',
				'FORMAT_MISMATCH'
			);
		}
		// Moving a match outside its team to the team it is in already keeps it there.
		const moves = own
			.filter((match) => match.teamId !== teamId || !match.filedByUser)
			.map((match) => ({ matchId: match.id, teamId }));
		if (moves.length) {
			await this.matchesRepository.moveMatches(moves, userId, true);
		}
		return { moved: moves.length };
	}

	/**
	 * Keeps matches in the team they are filed under although their six is another one (e.g. an
	 * earlier version of the team): they count for it again and sorting leaves them alone.
	 */
	async keep(userId: string, { matchIds }: KeepMatches): Promise<KeepMatchesResult> {
		const own = await this.matchesRepository.findOwnMatches(userId, matchIds);
		const keep = own.filter((match) => !match.filedByUser).map((match) => match.id);
		if (keep.length) {
			await this.matchesRepository.keepMatches(keep, userId);
		}
		return { kept: keep.length };
	}

	/**
	 * Repairs how the user's imported matches are filed: Bo3 sets spread over several matches become
	 * one match again, then every match moves to the team whose six matches its team preview.
	 * Matches no team fits stay where they are and are counted by team. Every change is a revision.
	 */
	async sort(userId: string): Promise<SortMatchesResult> {
		const merged = await this.mergeSplitSets(userId);
		const fits = await this.teamFits.fits(userId);
		const moves: Array<{ matchId: string; teamId: string }> = [];
		const unmatchedByTeam = new Map<string, number>();
		fits.forEach(({ fit, teamId, filedUnder }, matchId) => {
			if (fit === 'OTHER_TEAM' && teamId) {
				moves.push({ matchId, teamId });
			} else if (fit === 'NONE') {
				unmatchedByTeam.set(filedUnder, (unmatchedByTeam.get(filedUnder) ?? 0) + 1);
			}
		});
		if (moves.length) {
			await this.matchesRepository.moveMatches(moves, userId, false);
		}
		const unmatched = [...unmatchedByTeam.values()].reduce((total, count) => total + count, 0);
		return {
			merged,
			moved: moves.length,
			unchanged: fits.size - moves.length - unmatched,
			unmatched,
			unmatchedByTeam: [...unmatchedByTeam].map(([teamId, matches]) => ({ teamId, matches })),
		};
	}

	/** What the user's side used in each of the team's replay games (of `gameIds` when given). */
	private async gameMoves(userId: string, teamId: string, gameIds?: string[]) {
		const [rows, members, showdownNames] = await Promise.all([
			this.matchesRepository.findGameMoves(userId, teamId, gameIds),
			this.matchesRepository.findMembers(teamId),
			this.matchesRepository.findShowdownNames(userId),
		]);
		const memberOf = createBattleNameLookup(members, (member) => member.speciesName);
		return new Map(
			rows.map(({ gameId, raw, opponentName }) => {
				const tallies = playerMovesOf(raw, opponentName, showdownNames);
				return [gameId, { tallies, offPaste: findOffPasteMoves(tallies, memberOf) }];
			})
		);
	}

	/**
	 * Bo3 sets whose games ended up in several matches (e.g. private sets imported before their set
	 * id was read) are merged into the match created first. Returns how many sets were merged.
	 */
	private async mergeSplitSets(userId: string) {
		const setGames = await this.matchesRepository.findSetGames(userId);
		const sets = new Map<string, Map<string, { createdAt: Date; gameNumbers: number[] }>>();
		setGames.forEach(({ setId, matchId, createdAt, gameNumber }) => {
			const set = sets.get(setId) ?? new Map<string, { createdAt: Date; gameNumbers: number[] }>();
			const match = set.get(matchId) ?? { createdAt, gameNumbers: [] };
			set.set(matchId, { ...match, gameNumbers: [...match.gameNumbers, gameNumber] });
			sets.set(setId, set);
		});
		const merges = [...sets.values()].flatMap((set) => {
			const numbers = [...set.values()].flatMap((match) => match.gameNumbers);
			// Two games claiming the same number cannot share a match: leave such a set alone.
			if (set.size < 2 || new Set(numbers).size !== numbers.length) {
				return [];
			}
			const [keep, ...others] = [...set].sort(
				([, a], [, b]) => a.createdAt.getTime() - b.createdAt.getTime()
			);
			return keep ? [{ keepId: keep[0], otherIds: others.map(([matchId]) => matchId) }] : [];
		});
		for (const { keepId, otherIds } of merges) {
			// eslint-disable-next-line no-await-in-loop -- one transaction per set
			await this.matchesRepository.mergeMatches(keepId, otherIds, userId);
		}
		return merges.length;
	}

	/**
	 * Rules 1 and 2 for notes on a match of the team, and that every species exists; `alsoPicked` are
	 * more species the user's side may have picked.
	 */
	private async assertValidNotes(notes: MatchNotes, teamId: string, alsoPicked: string[] = []) {
		const setProblem = findSetProblem(
			notes.bestOf,
			notes.games.map((game) => game.result)
		);
		if (setProblem) {
			const detail = { location: VALIDATION_LOCATION.Body, field: setProblem.field };
			throw setProblem.code === 'SET_ALREADY_DECIDED'
				? new ConflictError(setProblem.message, setProblem.code, [
						{ ...detail, message: setProblem.message },
					])
				: new BadRequestError(setProblem.message, setProblem.code, [
						{ ...detail, message: setProblem.message },
					]);
		}
		const speciesIds = speciesOf(notes);
		const [members, known, baseSpecies] = await Promise.all([
			this.matchesRepository.findMembers(teamId),
			this.matchesRepository.findSpecies(speciesIds),
			this.matchesRepository.findBaseSpecies(),
		]);
		const names = new Map(known.map((record) => [record.id, record.name]));
		const unknown = [...new Set(speciesIds)].filter((speciesId) => !names.has(speciesId));
		if (unknown.length) {
			throw new BadRequestError(
				`Unknown Pokémon: ${unknown.join(', ')}`,
				'UNKNOWN_SPECIES',
				unknown.map((speciesId) => ({
					location: VALIDATION_LOCATION.Body,
					field: speciesId,
					message: 'Not a Pokémon of the dex',
				}))
			);
		}
		const problems = findPickProblems(notes, {
			teamSpecies: [...members.map((member) => member.speciesId), ...alsoPicked],
			baseOf: (speciesId) => baseSpecies.get(speciesId) ?? speciesId,
			nameOf: (speciesId) => names.get(speciesId) ?? speciesId,
		});
		if (problems.length) {
			throw new BadRequestError(problems[0]?.message ?? 'Invalid picks', 'INVALID_PICKS', problems);
		}
	}

	/** List items for the matches: their games with picks, sixes and how they fit the teams. */
	private async present(userId: string, records: MatchRecord[], fits: Map<string, ITeamFit>) {
		const matchGames = await this.matchesRepository.findGamesOfMatches(records.map((m) => m.id));
		const lookups = await this.lookups(
			userId,
			matchGames,
			records.map((m) => m.id),
			fits
		);
		return records.map((match) =>
			toMatchResponse(
				match,
				matchGames.filter((game) => game.matchId === match.id),
				lookups
			)
		);
	}

	private async assertOwnTeam(userId: string, teamId: string) {
		if (!(await this.matchesRepository.isOwnTeam(userId, teamId))) {
			throw new NotFoundError('Team not found', 'TEAM_NOT_FOUND');
		}
	}

	/** Picks, opponent sixes and species names for the games and matches shown. */
	private async lookups(
		userId: string,
		shownGames: IGameRecord[],
		matchIds: string[],
		fits: Map<string, ITeamFit>,
		moves: Map<string, { offPaste: IOffPasteMoveRecord[] }> = new Map(),
		moreSpecies: string[] = []
	): Promise<IMatchesLookups> {
		const [picks, sixes, tags, showdownNames] = await Promise.all([
			this.matchesRepository.findPicks(shownGames.map((game) => game.id)),
			this.matchesRepository.findOpponentSixes(matchIds),
			this.matchesRepository.findTags(matchIds),
			this.matchesRepository.findShowdownNames(userId),
		]);
		const speciesRecords = await this.matchesRepository.findSpecies([
			...picks.map((pick) => pick.speciesId),
			...[...sixes.values()].flat(),
			...matchIds.flatMap((matchId) => (fits.get(matchId)?.six ?? []).map(teamPreviewSpeciesId)),
			...[...moves.values()].flatMap(({ offPaste }) =>
				offPaste.filter((move) => !move.member).map((move) => toId(move.battleName))
			),
			...moreSpecies,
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
			tagsOf: (matchId) => tags.get(matchId) ?? [],
			fitOf: (matchId) => fits.get(matchId) ?? null,
			offPasteOf: (gameId) => moves.get(gameId)?.offPaste ?? [],
			showdownNames,
		};
	}
}
