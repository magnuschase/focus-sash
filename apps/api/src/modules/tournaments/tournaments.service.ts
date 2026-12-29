import { Inject, Injectable } from '@nestjs/common';
import {
	MAX_FOLLOWED_TOURNAMENTS,
	PLAYER_PLATFORM,
	TOURNAMENT_SOURCE,
	VALIDATION_LOCATION,
	type ImportTournament,
	type LimitlessStandingPage,
	type LimitlessStandingsQuery,
	type LimitlessTournamentPage,
	type LimitlessTournamentsQuery,
	type PlayerPlatform,
	type PokedataTournamentPage,
	type PokedataTournamentsQuery,
	type Tournament,
	type TournamentImport,
	type TournamentPage,
	type TournamentsQuery,
} from '@focus-sash/contracts';
import {
	findTeamForSix,
	HttpError,
	LIMITLESS_CUSTOM_FORMAT,
	limitlessSpeciesId,
	parseLimitlessTournamentId,
	parsePokedataTournamentId,
	pokedataTournamentUrl,
	type LimitlessDetails,
	type LimitlessStanding,
} from '@focus-sash/integrations';
import { BadGatewayError } from '../../common/errors/BadGatewayError';
import { BadRequestError } from '../../common/errors/BadRequestError';
import { ConflictError } from '../../common/errors/ConflictError';
import { NotFoundError } from '../../common/errors/NotFoundError';
import { ImportsService } from '../imports/imports.service';
import { findEntrant } from './findEntrant';
import type { ILimitlessSource } from './LimitlessSource.interface';
import { nameMatches } from './nameMatches';
import type { IPokedataSource } from './PokedataSource.interface';
import { regulationInName } from './regulationInName';
import { toTournamentResponse } from './tournaments.mapper';
import { LIMITLESS_SOURCE, POKEDATA_SOURCE, TOURNAMENTS_REPOSITORY } from './tournaments.tokens';
import type { INewTournament, ITournamentsRepository } from './TournamentsRepository.interface';

const limitlessUrl = (externalId: string) =>
	`https://play.limitlesstcg.com/tournament/${externalId}`;

const notFound = () => new NotFoundError('Tournament not found', 'TOURNAMENT_NOT_FOUND');

const body = (field: string, message: string) => [
	{ location: VALIDATION_LOCATION.Body, field, message },
];

/**
 * What Limitless's 400s mean: it answers so for a tournament it does not know ("Tournament not
 * found.", "Invalid tournament ID") and for one not over yet ("Tournament is not finished yet."), whose
 * details, standings and pairings it does not share until then.
 */
const limitlessRefusal = (error: HttpError) => {
	if (error.status !== 400) {
		return null;
	}
	if (/not finished/i.test(error.reason ?? '')) {
		return new ConflictError(
			'Limitless shares a tournament only once it is over: import it after its last round.',
			'TOURNAMENT_NOT_FINISHED'
		);
	}
	return /not found|invalid/i.test(error.reason ?? '') ? notFound() : null;
};

/**
 * Runs a request to a site; its failures become a 404 (no such tournament), what `refusal` makes of
 * them, or a 502.
 */
const fromSite =
	(site: string, unavailable: string, refusal: (error: HttpError) => Error | null = () => null) =>
	async <T>(request: () => Promise<T>): Promise<T> => {
		try {
			return await request();
		} catch (error) {
			if (error instanceof HttpError && error.status === 404) {
				throw notFound();
			}
			const refused = error instanceof HttpError ? refusal(error) : null;
			if (refused) {
				throw refused;
			}
			throw new BadGatewayError(
				error instanceof HttpError
					? `${site} answered with HTTP ${error.status}`
					: `${site} could not be reached`,
				unavailable
			);
		}
	};

const fromLimitless = fromSite('Limitless', 'LIMITLESS_UNAVAILABLE', limitlessRefusal);
const fromPokedata = fromSite('Pokedata', 'POKEDATA_UNAVAILABLE');

/**
 * Tournaments from Limitless and Pokedata: finding them, importing the user's rounds (their
 * opponents' team sheets included) into the team they played, and following them while they run.
 * Business rules: the user is found by their names on the site (Limitless's, or RK9's for Pokedata),
 * the team by the six they played (or the one they pick, in the tournament's format and in use), and
 * at most MAX_FOLLOWED_TOURNAMENTS are followed at once, none of them finished. Pokedata, and
 * Limitless for a custom tournament, do not say which format it was played in, so each user's rounds
 * are of the format of their team; the regulation in its name and what others imported it with only
 * decide between teams of theirs with the same six.
 */
@Injectable()
export class TournamentsService {
	constructor(
		@Inject(TOURNAMENTS_REPOSITORY) private readonly tournamentsRepository: ITournamentsRepository,
		@Inject(LIMITLESS_SOURCE) private readonly limitless: ILimitlessSource,
		@Inject(POKEDATA_SOURCE) private readonly pokedata: IPokedataSource,
		private readonly imports: ImportsService
	) {}

	async list(userId: string, query: TournamentsQuery): Promise<TournamentPage> {
		const { items, total } = await this.tournamentsRepository.findPage(userId, query);
		return {
			items: items.map(toTournamentResponse),
			page: query.page,
			pageSize: query.pageSize,
			total,
		};
	}

	async get(userId: string, tournamentId: string): Promise<Tournament> {
		const record = await this.tournamentsRepository.findOne(userId, tournamentId);
		if (!record) {
			throw notFound();
		}
		return toTournamentResponse(record);
	}

	/**
	 * Recent Limitless tournaments of a format, newest first, each with the user's import of it. Many
	 * organizers set theirs up as a custom one, whose regulation Limitless does not say: those are
	 * listed too, unless their name gives another regulation. Limitless cannot search by name, so its
	 * latest tournaments are searched here.
	 */
	async searchLimitless(
		userId: string,
		{ formatId, q, page, pageSize }: LimitlessTournamentsQuery
	): Promise<LimitlessTournamentPage> {
		const formats = await this.tournamentsRepository.findFormats();
		const regulation = formats.find((format) => format.id === formatId)?.regulation;
		if (!regulation) {
			throw new BadRequestError('No such format', 'FORMAT_NOT_FOUND', [
				{ location: VALIDATION_LOCATION.Query, field: 'formatId', message: 'No such format' },
			]);
		}
		const regulations = formats.map((format) => format.regulation);
		const [listed, custom] = await fromLimitless(() =>
			Promise.all([
				this.limitless.latestTournaments(regulation),
				this.limitless.latestTournaments(LIMITLESS_CUSTOM_FORMAT),
			])
		);
		const matching = [
			...listed,
			...custom.filter(
				({ name }) => (regulationInName(name, regulations) ?? regulation) === regulation
			),
		]
			.filter(({ name }) => !q || nameMatches(name, q))
			.sort((a, b) => Date.parse(b.date) - Date.parse(a.date));
		const found = matching.slice((page - 1) * pageSize, page * pageSize);
		const imported = await this.tournamentsRepository.findImported(
			userId,
			TOURNAMENT_SOURCE.Limitless,
			found.map((tournament) => tournament.id)
		);
		return {
			items: found.map((tournament) => ({
				externalId: tournament.id,
				name: tournament.name,
				url: limitlessUrl(tournament.id),
				startsAt: new Date(tournament.date).toISOString(),
				players: tournament.players,
				custom: tournament.format === LIMITLESS_CUSTOM_FORMAT,
				tournamentId: imported.get(tournament.id) ?? null,
			})),
			page,
			pageSize,
			hasMore: matching.length > page * pageSize,
		};
	}

	/** Pokedata's VGC tournaments, newest first, each with the user's import of it. */
	async searchPokedata(
		userId: string,
		{ q, page, pageSize }: PokedataTournamentsQuery
	): Promise<PokedataTournamentPage> {
		const events = await fromPokedata(() => this.pokedata.events());
		const named = q ? events.filter((event) => nameMatches(event.name, q)) : events;
		const found = named.slice((page - 1) * pageSize, page * pageSize);
		const imported = await this.tournamentsRepository.findImported(
			userId,
			TOURNAMENT_SOURCE.Pokedata,
			found.map((event) => event.id)
		);
		return {
			items: found.map((event) => ({
				externalId: event.id,
				name: event.name,
				url: pokedataTournamentUrl(event.id),
				startsAt: event.startsAt.toISOString(),
				tournamentId: imported.get(event.id) ?? null,
			})),
			page,
			pageSize,
			hasMore: named.length > page * pageSize,
		};
	}

	/**
	 * A Limitless tournament's standings, best placing first (those without one, e.g. dropped
	 * players, last), each player with the team sheet they played; one player's with `player`.
	 */
	async limitlessStandings(
		externalId: string,
		query: LimitlessStandingsQuery
	): Promise<LimitlessStandingPage> {
		const [details, standings] = await Promise.all([
			fromLimitless(() => this.limitless.details(externalId)),
			fromLimitless(() => this.limitless.standings(externalId)),
		]);
		return this.toStandingPage(
			{
				externalId,
				name: details.name,
				url: limitlessUrl(externalId),
				startsAt: new Date(details.date).toISOString(),
				players: details.players,
			},
			standings,
			query
		);
	}

	/** A Pokedata tournament's Masters standings, in the same shape. */
	async pokedataStandings(
		externalId: string,
		query: LimitlessStandingsQuery
	): Promise<LimitlessStandingPage> {
		const event = await fromPokedata(() => this.pokedata.tournament(externalId));
		return this.toStandingPage(
			{
				externalId,
				name: event.name,
				url: pokedataTournamentUrl(externalId),
				startsAt: event.startsAt.toISOString(),
				players: event.standings.length,
			},
			event.standings,
			query
		);
	}

	private async toStandingPage(
		tournament: LimitlessStandingPage['tournament'],
		standings: LimitlessStanding[],
		{ page, pageSize, player }: LimitlessStandingsQuery
	): Promise<LimitlessStandingPage> {
		const ranked = [...standings].sort(
			(a, b) =>
				(a.placing ?? Number.MAX_SAFE_INTEGER) - (b.placing ?? Number.MAX_SAFE_INTEGER) ||
				b.record.wins - a.record.wins
		);
		const wanted = player
			? [findEntrant(ranked, [player])].filter((found) => found !== null)
			: ranked;
		const shown = wanted.slice((page - 1) * pageSize, page * pageSize);
		const known = new Map(
			(
				await this.tournamentsRepository.findSpecies(
					shown.flatMap((standing) =>
						(standing.decklist ?? []).map((member) => limitlessSpeciesId(member.id))
					)
				)
			).map((record) => [record.id, record])
		);
		return {
			tournament,
			items: shown.map((standing) => ({
				player: standing.player,
				name: standing.name,
				placing: standing.placing,
				record: standing.record,
				team: (standing.decklist ?? []).flatMap((member) => {
					const mon = known.get(limitlessSpeciesId(member.id));
					return mon
						? [
								{
									mon: { speciesId: mon.id, name: mon.name, spriteId: mon.spriteId },
									item: member.item,
									ability: member.ability,
									nature: member.nature,
									moves: (member.attacks ?? []).slice(0, 4),
								},
							]
						: [];
				}),
			})),
			page,
			pageSize,
			total: wanted.length,
		};
	}

	/**
	 * Stores the tournament and the user's entry of it, then queues the import of their rounds. A
	 * tournament imported before gets its new rounds; its matches stay as they are.
	 */
	async import(userId: string, input: ImportTournament): Promise<TournamentImport> {
		const pokedataId = parsePokedataTournamentId(input.tournament);
		return pokedataId
			? this.importFromPokedata(userId, pokedataId, input)
			: this.importFromLimitless(userId, input);
	}

	private async importFromLimitless(
		userId: string,
		input: ImportTournament
	): Promise<TournamentImport> {
		const externalId = parseLimitlessTournamentId(input.tournament);
		if (!externalId) {
			throw new BadRequestError(
				'Not a Limitless or Pokedata tournament link',
				'INVALID_TOURNAMENT_LINK',
				body('tournament', 'Paste the tournament’s link from Limitless or Pokedata')
			);
		}
		const details = await fromLimitless(() => this.limitless.details(externalId));
		const { formatId, likely } = await this.formatOf(externalId, details);
		const standings = await fromLimitless(() => this.limitless.standings(externalId));
		const entrant = await this.entrantOf(
			userId,
			standings,
			input.player,
			PLAYER_PLATFORM.Limitless
		);
		const team = await this.teamOf(userId, formatId, entrant, input.teamId, 'Limitless', likely);
		return this.enter(
			userId,
			{
				source: TOURNAMENT_SOURCE.Limitless,
				externalId,
				name: details.name,
				formatId: team.formatId,
				startsAt: new Date(details.date),
				players: details.players,
				organizer: details.organizer?.name ?? null,
				url: limitlessUrl(externalId),
				phases: details.phases,
			},
			entrant,
			team.id,
			input.follow
		);
	}

	private async importFromPokedata(
		userId: string,
		externalId: string,
		input: ImportTournament
	): Promise<TournamentImport> {
		const event = await fromPokedata(() => this.pokedata.tournament(externalId));
		const entrant = await this.entrantOf(
			userId,
			event.standings,
			input.player,
			PLAYER_PLATFORM.Rk9
		);
		const likely = await this.tournamentsRepository.findTournamentFormat(
			TOURNAMENT_SOURCE.Pokedata,
			externalId
		);
		const team = await this.teamOf(userId, null, entrant, input.teamId, 'Pokedata', likely);
		return this.enter(
			userId,
			{
				source: TOURNAMENT_SOURCE.Pokedata,
				externalId,
				name: event.name,
				formatId: team.formatId,
				startsAt: event.startsAt,
				players: event.standings.length,
				organizer: null,
				url: pokedataTournamentUrl(externalId),
				phases: [],
			},
			entrant,
			team.id,
			input.follow
		);
	}

	private async enter(
		userId: string,
		tournament: INewTournament,
		entrant: LimitlessStanding,
		teamId: string,
		wantsToFollow: boolean
	): Promise<TournamentImport> {
		const tournamentId = await this.tournamentsRepository.saveTournament(tournament);
		const current = await this.tournamentsRepository.findOne(userId, tournamentId);
		const follow = wantsToFollow && !current?.followed;
		if (follow) {
			await this.assertCanFollow(userId, tournamentId, current?.finishedAt ?? null);
		}
		await this.tournamentsRepository.saveEntry({
			userId,
			tournamentId,
			teamId,
			player: entrant.player,
			playerName: entrant.name,
			placing: entrant.placing,
			wins: entrant.record.wins,
			losses: entrant.record.losses,
			ties: entrant.record.ties,
			droppedRound: entrant.drop,
			follow,
		});
		return this.queueImport(userId, tournamentId);
	}

	/** Imports the tournament's new rounds now. */
	async sync(userId: string, tournamentId: string): Promise<TournamentImport> {
		await this.get(userId, tournamentId);
		return this.queueImport(userId, tournamentId);
	}

	/** Follows a running tournament: its new rounds are imported every few minutes. */
	async follow(userId: string, tournamentId: string): Promise<TournamentImport> {
		const record = await this.tournamentsRepository.findOne(userId, tournamentId);
		if (!record) {
			throw notFound();
		}
		if (!record.followed) {
			await this.assertCanFollow(userId, tournamentId, record.finishedAt);
			await this.tournamentsRepository.setFollowed(userId, tournamentId, true);
		}
		return this.queueImport(userId, tournamentId);
	}

	async unfollow(userId: string, tournamentId: string) {
		await this.get(userId, tournamentId);
		await this.tournamentsRepository.setFollowed(userId, tournamentId, false);
	}

	private async queueImport(userId: string, tournamentId: string): Promise<TournamentImport> {
		const tournament = await this.get(userId, tournamentId);
		const job = await this.imports.importTournament(userId, tournament.entry.team.id, tournamentId);
		return { job, tournament };
	}

	private async assertCanFollow(userId: string, tournamentId: string, finishedAt: Date | null) {
		if (finishedAt) {
			throw new ConflictError(
				'The tournament is over: there are no new rounds to follow.',
				'TOURNAMENT_FINISHED'
			);
		}
		const followed = await this.tournamentsRepository.countFollowed(userId, tournamentId);
		if (followed >= MAX_FOLLOWED_TOURNAMENTS) {
			throw new ConflictError(
				`You follow ${MAX_FOLLOWED_TOURNAMENTS} tournaments already: stop following one first.`,
				'FOLLOW_LIMIT'
			);
		}
	}

	/**
	 * Our format of a Limitless VGC tournament. A custom one has none (`formatId` is null): the
	 * regulation its name gives, or else what others imported it with, is only `likely`.
	 */
	private async formatOf(externalId: string, { game, format, name }: LimitlessDetails) {
		const formats = await this.tournamentsRepository.findFormats();
		const idOf = (regulation: string | null) =>
			formats.find((known) => known.regulation === regulation)?.id ?? null;
		if (game === 'VGC' && (format === null || format === LIMITLESS_CUSTOM_FORMAT)) {
			const named = regulationInName(
				name,
				formats.map((known) => known.regulation)
			);
			const likely =
				idOf(named) ??
				(await this.tournamentsRepository.findTournamentFormat(
					TOURNAMENT_SOURCE.Limitless,
					externalId
				));
			return { formatId: null, likely };
		}
		const formatId = game === 'VGC' ? idOf(format) : null;
		if (!formatId) {
			throw new BadRequestError(
				`${name} is played in ${format ?? 'a format'} that Focus Sash does not support`,
				'UNSUPPORTED_FORMAT',
				body('tournament', 'Not a VGC tournament in a supported regulation')
			);
		}
		return { formatId, likely: null };
	}

	private async entrantOf(
		userId: string,
		standings: LimitlessStanding[],
		player: string | undefined,
		platform: PlayerPlatform
	) {
		const names = player
			? [player]
			: await this.tournamentsRepository.findPlayerNames(userId, platform);
		if (!names.length) {
			const rk9 = platform === PLAYER_PLATFORM.Rk9;
			throw new ConflictError(
				`Add your ${rk9 ? 'RK9 name' : 'Limitless username'} in your profile, or say which player you were.`,
				rk9 ? 'NO_RK9_ALIAS' : 'NO_LIMITLESS_ALIAS'
			);
		}
		const entrant = findEntrant(standings, names);
		if (!entrant) {
			throw new BadRequestError(
				`${names.join(', ')} did not play in this tournament`,
				'PLAYER_NOT_FOUND',
				body('player', 'Not a player of this tournament')
			);
		}
		return entrant;
	}

	/**
	 * The team picked (the user's, in the tournament's format and in use), or the one whose six the
	 * user's team sheet shows. A null format is one the site does not name: any of the user's teams
	 * will do, one of the `likely` format first.
	 */
	private async teamOf(
		userId: string,
		formatId: string | null,
		entrant: LimitlessStanding,
		teamId: string | undefined,
		site: string,
		likely: string | null = null
	) {
		if (teamId) {
			const team = await this.tournamentsRepository.findTeam(userId, teamId);
			if (!team) {
				throw new NotFoundError('Team not found', 'TEAM_NOT_FOUND');
			}
			if (formatId && team.formatId !== formatId) {
				throw new BadRequestError(
					'The team is of another format than the tournament',
					'FORMAT_MISMATCH',
					body('teamId', 'A team of the tournament’s format')
				);
			}
			if (team.archivedAt) {
				throw new ConflictError(
					'Restore the team before importing games into it.',
					'TEAM_ARCHIVED'
				);
			}
			return { id: team.id, formatId: team.formatId };
		}
		const six = (entrant.decklist ?? []).map((member) => member.id);
		const [candidates, baseSpecies] = await Promise.all([
			this.tournamentsRepository.findTeamCandidates(userId),
			this.tournamentsRepository.findBaseSpecies(),
		]);
		const findTeam = (format: string | null) =>
			findTeamForSix(
				six,
				format,
				candidates,
				(speciesId) => baseSpecies.get(speciesId) ?? speciesId
			);
		const found = findTeam(formatId ?? likely) ?? findTeam(formatId);
		const team = candidates.find((candidate) => candidate.id === found);
		if (!team) {
			throw new BadRequestError(
				six.length
					? `None of your teams has the six you played (${(entrant.decklist ?? []).map((member) => member.name).join(', ')}): import it, or pick a team.`
					: `${site} has no team sheet of yours: pick the team you played.`,
				'NO_MATCHING_TEAM',
				body('teamId', 'Pick the team you played')
			);
		}
		return { id: team.id, formatId: team.formatId };
	}
}
