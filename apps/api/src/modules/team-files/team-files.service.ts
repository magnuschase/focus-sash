import { Inject, Injectable } from '@nestjs/common';
import {
	findFreeFormats,
	type ImportTeamFile,
	type MatchNotes,
	type Team,
	type TeamFile,
	type TeamFileImport,
} from '@focus-sash/contracts';
import type { IReplayNotesPayload } from '@focus-sash/db';
import { parseReplayUrl, replayUrl, toId } from '@focus-sash/integrations';
import type { ISessionUser } from '../../auth/SessionUser.interface';
import { CLOCK } from '../../common/clock/clock.provider';
import type { IClock } from '../../common/clock/Clock.interface';
import { AppError } from '../../common/errors/AppError';
import { ConflictError } from '../../common/errors/ConflictError';
import { NotFoundError } from '../../common/errors/NotFoundError';
import { AliasesService } from '../aliases/aliases.service';
import { ArchetypesService } from '../archetypes/archetypes.service';
import { ImportsService } from '../imports/imports.service';
import { MatchesService } from '../matches/matches.service';
import { PlannerService } from '../planner/planner.service';
import { TeamsService } from '../teams/teams.service';
import { toTeamFile } from './toTeamFile';
import { TEAM_FILES_REPOSITORY } from './team-files.tokens';
import type { ITeamFilesRepository } from './TeamFilesRepository.interface';

const toDate = (value: string | null) => (value ? new Date(value) : null);

/** Teams in the app's own file format, with everything noted about them, to back up or move. */
@Injectable()
export class TeamFilesService {
	constructor(
		@Inject(TEAM_FILES_REPOSITORY) private readonly teamFilesRepository: ITeamFilesRepository,
		private readonly teams: TeamsService,
		private readonly aliases: AliasesService,
		private readonly archetypes: ArchetypesService,
		private readonly matches: MatchesService,
		private readonly imports: ImportsService,
		private readonly planner: PlannerService,
		@Inject(CLOCK) private readonly clock: IClock
	) {}

	/** The user's team with its paste, their names and archetypes, matches, tournaments and plans. */
	async exportTeam(userId: string, teamId: string): Promise<TeamFile> {
		const team = await this.teamFilesRepository.findTeam(userId, teamId);
		if (!team) {
			throw new NotFoundError('Team not found', 'TEAM_NOT_FOUND');
		}
		if (!team.pasteText) {
			throw new ConflictError(
				'The team has no paste to export: import it again from its paste first.',
				'TEAM_HAS_NO_PASTE'
			);
		}
		const [aliases, archetypes, matches, tournaments, plannedOpponents] = await Promise.all([
			this.teamFilesRepository.findAliases(userId),
			this.teamFilesRepository.findOwnArchetypes(userId, team.formatId),
			this.teamFilesRepository.findMatches(userId, teamId),
			this.teamFilesRepository.findTournaments(userId, teamId),
			this.teamFilesRepository.findPlannedOpponents(teamId),
		]);
		return toTeamFile({
			team,
			pasteText: team.pasteText,
			aliases,
			archetypes,
			matches,
			tournaments,
			plannedOpponents,
			exportedAt: this.clock.now(),
		});
	}

	/**
	 * Brings a team file in: a new team from its paste (or one of the user's teams of its format),
	 * the user's names and archetypes it has that they do not, its tournaments, every match noted by
	 * hand or from a tournament (checked as notes are, those the user has already left out), the
	 * planned opponents, and the matches played on Showdown as a replay import that files them as the
	 * file has them. What cannot come over is reported as a warning.
	 */
	async importTeam(user: ISessionUser, { file, teamId }: ImportTeamFile): Promise<TeamFileImport> {
		const warnings: string[] = [];
		const team = teamId
			? await this.chosenTeam(user.id, teamId, file.team.formatId)
			: await this.newTeam(user.id, file.team);
		await this.addAliases(user.id, file.aliases, warnings);
		const archetypes = await this.addArchetypes(user, team.formatId, file.archetypes, warnings);
		const tournamentIds = new Map<string, string>();
		for (const { entry, ...tournament } of file.tournaments) {
			// eslint-disable-next-line no-await-in-loop -- a few tournaments, each stored once
			const id = await this.teamFilesRepository.saveTournament({
				...tournament,
				formatId: team.formatId,
				startsAt: new Date(tournament.startsAt),
				finishedAt: tournament.finishedAt ? new Date(tournament.finishedAt) : null,
			});
			tournamentIds.set(tournament.externalId, id);
			if (entry) {
				// eslint-disable-next-line no-await-in-loop -- one entry per tournament
				await this.teamFilesRepository.saveEntry(user.id, id, team.id, entry);
			}
		}
		const played = (match: TeamFile['matches'][number]) =>
			match.games.some((game) => game.replayUrl && parseReplayUrl(game.replayUrl));
		const noted = await this.addNotedMatches(
			user.id,
			team,
			file.matches.filter((match) => !played(match)),
			tournamentIds,
			warnings
		);
		const planned = await this.addPlannedOpponents(
			user.id,
			team,
			file.plannedOpponents,
			noted.refs,
			warnings
		);
		const job = await this.queuePlayedMatches(
			user.id,
			team.id,
			file.matches.filter(played),
			planned.waiting,
			warnings
		);
		return {
			team: { id: team.id, name: team.name },
			matches: noted.added,
			skippedMatches: noted.skipped,
			job,
			archetypes,
			plannedOpponents: planned.added,
			warnings,
		};
	}

	private async chosenTeam(userId: string, teamId: string, formatId: string) {
		const team = await this.teams.get(userId, teamId);
		if (team.archivedAt) {
			throw new ConflictError('Restore the team before importing into it.', 'TEAM_ARCHIVED');
		}
		if (team.formatId !== formatId) {
			throw new ConflictError(
				"The file's team plays another format: import it into a team of the same format.",
				'FORMAT_MISMATCH'
			);
		}
		return team;
	}

	private async newTeam(userId: string, { name, formatId, pasteUrl, pasteText }: TeamFile['team']) {
		const team = await this.teams.import(userId, { name, formatId, pasteText });
		if (pasteUrl) {
			await this.teamFilesRepository.setTeamPasteUrl(team.id, pasteUrl);
		}
		return team;
	}

	/** Adds the names the user does not have yet (of any platform). */
	private async addAliases(userId: string, aliases: TeamFile['aliases'], warnings: string[]) {
		const known = new Set(
			(await this.aliases.list(userId)).map((alias) => `${alias.platform}:${toId(alias.handle)}`)
		);
		const fresh = aliases.filter(
			(alias, index) =>
				!known.has(`${alias.platform}:${toId(alias.handle)}`) &&
				aliases.findIndex(
					(other) => other.platform === alias.platform && toId(other.handle) === toId(alias.handle)
				) === index
		);
		for (const alias of fresh) {
			try {
				// eslint-disable-next-line no-await-in-loop -- a few names, each checked against the limit
				await this.aliases.create(userId, alias);
			} catch (error) {
				if (!(error instanceof AppError)) {
					throw error;
				}
				warnings.push(`The name "${alias.handle}" was not added: ${error.message}`);
			}
		}
	}

	/**
	 * Adds the archetypes of the file the user has none of by name in the team's format, restricted as
	 * the file says; the formats their own archetype of the name has stay with it. Returns how many.
	 */
	private async addArchetypes(
		user: ISessionUser,
		formatId: string,
		archetypes: TeamFile['archetypes'],
		warnings: string[]
	) {
		const known = await this.teamFilesRepository.findArchetypeNames(user.id, formatId);
		const fresh = archetypes.filter((item) => !known.has(item.name.toLowerCase()));
		const [taken, knownFormats] = await Promise.all([
			this.teamFilesRepository.findOwnArchetypeFormats(
				user.id,
				fresh.map((archetype) => archetype.name)
			),
			this.teamFilesRepository.findKnownFormats(fresh.flatMap((archetype) => archetype.formatIds)),
		]);
		let added = 0;
		for (const archetype of fresh) {
			// It came with the team, so it applies to the team's format whatever else the file says.
			const wanted = archetype.formatIds.length
				? [...new Set([formatId, ...archetype.formatIds.filter((id) => knownFormats.has(id))])]
				: [];
			const formatIds = findFreeFormats(
				formatId,
				wanted,
				taken.get(archetype.name.toLowerCase()) ?? []
			);
			try {
				// eslint-disable-next-line no-await-in-loop -- each one tags the user's matches again
				await this.archetypes.create(user, { ...archetype, formatIds, preset: false });
				known.add(archetype.name.toLowerCase());
				added += 1;
			} catch (error) {
				if (!(error instanceof AppError)) {
					throw error;
				}
				warnings.push(`The archetype "${archetype.name}" was not added: ${error.message}`);
			}
		}
		return added;
	}

	/** Stores the matches noted by hand or from a tournament; returns what it did, by file ref. */
	private async addNotedMatches(
		userId: string,
		team: Team,
		matches: TeamFile['matches'],
		tournamentIds: Map<string, string>,
		warnings: string[]
	) {
		const refs = new Map<string, string>();
		let added = 0;
		let skipped = 0;
		for (const match of matches) {
			const games = [...match.games].sort((a, b) => a.gameNumber - b.gameNumber);
			const notes: MatchNotes = {
				opponentName: match.opponentName,
				roundLabel: match.roundLabel,
				bestOf: match.bestOf,
				playedAt: match.playedAt,
				notes: match.notes,
				opponentTeam: match.opponentTeam,
				games: games.map(({ result, notes: gameNotes, picks, opponentPicks, videoUrl }) => ({
					result,
					notes: gameNotes,
					picks,
					opponentPicks,
					videoUrl,
				})),
			};
			const tournamentId = match.tournament
				? tournamentIds.get(match.tournament.externalId)
				: undefined;
			try {
				// eslint-disable-next-line no-await-in-loop -- one match per transaction, in order
				const matchId = await this.matches.importMatch(userId, team, notes, {
					source: match.source,
					tournament:
						match.tournament && tournamentId
							? { id: tournamentId, roundKey: match.tournament.roundKey }
							: null,
					filedByUser: match.filedByUser,
					sourceState: match.sourceState,
					gamePlayedAt: games.map((game) => toDate(game.playedAt)),
					gameReviewedAt: games.map((game) => toDate(game.reviewedAt)),
					tags: match.tags,
				});
				if (matchId) {
					refs.set(match.ref, matchId);
					added += 1;
				} else {
					skipped += 1;
				}
			} catch (error) {
				if (!(error instanceof AppError)) {
					throw error;
				}
				warnings.push(
					`The match against ${match.opponentName} on ${match.playedAt.slice(0, 10)} was not added: ${error.message}`
				);
			}
		}
		return { refs, added, skipped };
	}

	/**
	 * Queues the matches played on Showdown as a replay import into the team: the worker reads the
	 * replays again and files each match as the file has it, with what the user changed and noted.
	 * `waiting` has the planned opponents to point at each match, by its ref.
	 */
	private async queuePlayedMatches(
		userId: string,
		teamId: string,
		matches: TeamFile['matches'],
		waiting: Map<string, string[]>,
		warnings: string[]
	) {
		const link = (url: string | null) => {
			const ref = url ? parseReplayUrl(url) : null;
			return ref ? replayUrl(ref) : null;
		};
		const games: Record<string, string> = {};
		const sets: IReplayNotesPayload['notes']['sets'] = [];
		const problems = await this.matches.findImportProblems(matches);
		matches.forEach((match, index) => {
			const filedGames = match.games.map(({ replayUrl: replay, ...game }) => ({
				...game,
				url: link(replay),
			}));
			filedGames.forEach(({ url, notes }) => {
				if (url && notes.trim()) {
					games[url] = notes.trim();
				}
			});
			const problem = problems[index];
			if (problem) {
				warnings.push(
					`The match against ${match.opponentName} on ${match.playedAt.slice(0, 10)} is added as its replays show it: ${problem}`
				);
			}
			sets.push({
				urls: filedGames.flatMap(({ url }) => url ?? []),
				notes: match.notes,
				tags: match.tags.filter((tag) => !tag.hidden).map((tag) => tag.name),
				hiddenTags: match.tags.filter((tag) => tag.hidden).map((tag) => tag.name),
				roundLabel: match.roundLabel,
				opponentTeam: match.opponentTeam,
				match: problem
					? undefined
					: {
							opponentName: match.opponentName,
							bestOf: match.bestOf,
							playedAt: match.playedAt,
							filedByUser: match.filedByUser,
							games: filedGames,
							plannedOpponentIds: waiting.get(match.ref) ?? [],
						},
			});
		});
		const urls = [...new Set(sets.flatMap((set) => set.urls))];
		if (!urls.length) {
			return null;
		}
		try {
			return await this.imports.importReplays(userId, { teamId, urls }, { games, sets });
		} catch (error) {
			if (!(error instanceof AppError)) {
				throw error;
			}
			warnings.push(`The ${urls.length} replays were not imported: ${error.message}`);
			return null;
		}
	}

	/**
	 * Adds the planned opponents the team has none of by name, pointing at the imported match each
	 * was taken from, with the tags given them by hand. Those taken from a match that is not there yet
	 * (its replays are still to be read) are returned as `waiting`, by the match's ref.
	 */
	private async addPlannedOpponents(
		userId: string,
		{ id: teamId, formatId }: { id: string; formatId: string },
		plannedOpponents: TeamFile['plannedOpponents'],
		refs: Map<string, string>,
		warnings: string[]
	) {
		const known = await this.teamFilesRepository.findPlannedNames(teamId);
		const waiting = new Map<string, string[]>();
		let added = 0;
		const fresh = plannedOpponents.filter((planned) => !known.has(planned.name.toLowerCase()));
		for (const { sourceMatchRef, source, tags, ...planned } of fresh) {
			try {
				// eslint-disable-next-line no-await-in-loop -- planned opponents keep the file's order
				const { id } = await this.planner.create(
					userId,
					{
						...planned,
						teamId,
						sourceMatchId: sourceMatchRef ? refs.get(sourceMatchRef) : undefined,
					},
					source
				);
				if (sourceMatchRef && !refs.has(sourceMatchRef)) {
					waiting.set(sourceMatchRef, [...(waiting.get(sourceMatchRef) ?? []), id]);
				}
				if (tags.length) {
					// eslint-disable-next-line no-await-in-loop -- right after it is added
					await this.teamFilesRepository.tagPlannedOpponent({ id, userId, formatId }, tags);
				}
				added += 1;
			} catch (error) {
				if (!(error instanceof AppError)) {
					throw error;
				}
				warnings.push(`The planned team "${planned.name}" was not added: ${error.message}`);
			}
		}
		return { added, waiting };
	}
}
