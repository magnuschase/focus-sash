import { Inject, Injectable } from '@nestjs/common';
import {
	MATCH_CONFIDENCE,
	PLANNED_OPPONENT_SOURCE,
	VALIDATION_LOCATION,
	findShownMegas,
	scoreArchetypes,
	type CreatePlannedOpponent,
	type PlannedMatch,
	type PlannedOpponent,
	type PlannedOpponentSource,
	type PlannedOpponentPage,
	type PlannedOpponentsQuery,
	type ReorderPlannedOpponents,
	type SavePlannedOpponent,
	type UpdatePlannedOpponent,
} from '@focus-sash/contracts';
import { parsePokepasteId, replayUrl } from '@focus-sash/integrations';
import { BadRequestError } from '../../common/errors/BadRequestError';
import { ConflictError } from '../../common/errors/ConflictError';
import { NotFoundError } from '../../common/errors/NotFoundError';
import { toWinRecord } from '../analytics/toWinRecord';
import { TeamFitsService } from '../matches/team-fits.service';
import { confidenceOf } from './confidenceOf';
import { findPlanProblems } from './findPlanProblems';
import { toPlannedOpponentResponse } from './planner.mapper';
import { PLANNER_REPOSITORY } from './planner.tokens';
import type {
	IPlannedOpponentRecord,
	IPlannerMatchRecord,
	IPlannerRepository,
} from './PlannerRepository.interface';

/** Where a new planned opponent's six comes from. */
const sourceOf = ({
	sourceMatchId,
	limitlessTournamentId,
	pokedataTournamentId,
}: CreatePlannedOpponent) => {
	if (sourceMatchId) {
		return PLANNED_OPPONENT_SOURCE.FromMatch;
	}
	if (pokedataTournamentId) {
		return PLANNED_OPPONENT_SOURCE.Pokedata;
	}
	return limitlessTournamentId ? PLANNED_OPPONENT_SOURCE.Limitless : PLANNED_OPPONENT_SOURCE.Manual;
};

/** A pokepast.es link as it is stored, `https://pokepast.es/<id>`; anything else is refused. */
const toPasteLink = (pasteUrl: string | null) => {
	if (pasteUrl === null) {
		return null;
	}
	const id = parsePokepasteId(pasteUrl);
	if (!id) {
		throw new BadRequestError('Not a pokepast.es link', 'INVALID_PASTE_LINK', [
			{ location: VALIDATION_LOCATION.Body, field: 'pasteUrl', message: 'Not a pokepast.es link' },
		]);
	}
	return `https://pokepast.es/${id}`;
};

const notFound = () =>
	new NotFoundError('Planned opponent not found', 'PLANNED_OPPONENT_NOT_FOUND');

const staleVersion = () =>
	new ConflictError(
		'The opponent team was changed since you opened it: reload it and make your edit again.',
		'STALE_VERSION'
	);

/**
 * The matchup planner of a team: the opposing teams the user prepares it for, each with plans
 * (business rule 8) and the team's matches against it. Edits need the version they were made
 * from (business rule 4).
 */
@Injectable()
export class PlannerService {
	constructor(
		@Inject(PLANNER_REPOSITORY) private readonly plannerRepository: IPlannerRepository,
		private readonly teamFits: TeamFitsService
	) {}

	async list(userId: string, query: PlannedOpponentsQuery): Promise<PlannedOpponentPage> {
		const formatId = await this.ownTeamFormat(userId, query.teamId);
		const { items, total } = await this.plannerRepository.findPage(userId, query);
		return {
			items: await this.present(userId, query.teamId, formatId, items),
			page: query.page,
			pageSize: query.pageSize,
			total,
		};
	}

	getOne(userId: string, plannedOpponentId: string): Promise<PlannedOpponent> {
		return this.get(userId, plannedOpponentId);
	}

	/** `source` says where its six came from, when it is not told by the input (e.g. an import). */
	async create(
		userId: string,
		input: CreatePlannedOpponent,
		source: PlannedOpponentSource = sourceOf(input)
	): Promise<PlannedOpponent> {
		await this.ownTeamFormat(userId, input.teamId);
		if (
			input.sourceMatchId &&
			!(await this.plannerRepository.isOwnMatch(userId, input.sourceMatchId))
		) {
			throw new NotFoundError('Match not found', 'MATCH_NOT_FOUND');
		}
		await this.assertValid(input, input.teamId);
		const id = await this.plannerRepository.create(userId, {
			...input,
			pasteUrl: toPasteLink(input.pasteUrl),
			source,
		});
		return this.get(userId, id);
	}

	async update(
		userId: string,
		plannedOpponentId: string,
		{ version, ...input }: UpdatePlannedOpponent
	): Promise<PlannedOpponent> {
		const current = await this.plannerRepository.findOne(userId, plannedOpponentId);
		if (!current) {
			throw notFound();
		}
		if (current.version !== version) {
			throw staleVersion();
		}
		await this.assertValid(input, current.teamId);
		const saved = { ...input, pasteUrl: toPasteLink(input.pasteUrl) };
		if (!(await this.plannerRepository.update(plannedOpponentId, saved, version))) {
			throw staleVersion();
		}
		return this.get(userId, plannedOpponentId);
	}

	async delete(userId: string, plannedOpponentId: string) {
		if (!(await this.plannerRepository.findOne(userId, plannedOpponentId))) {
			throw notFound();
		}
		await this.plannerRepository.delete(plannedOpponentId);
	}

	/** Puts the team's planned opponents in a new order, which has to hold each of them once. */
	async reorder(userId: string, { teamId, ids }: ReorderPlannedOpponents) {
		await this.ownTeamFormat(userId, teamId);
		const current = await this.plannerRepository.findIdsOfTeam(teamId);
		const given = new Set(ids);
		if (
			given.size !== ids.length ||
			given.size !== current.length ||
			current.some((id) => !given.has(id))
		) {
			throw new BadRequestError(
				'Give every opponent team of the planner once, in the new order.',
				'INVALID_ORDER',
				[
					{
						location: VALIDATION_LOCATION.Body,
						field: 'ids',
						message: 'Every opponent team of the planner, each once',
					},
				]
			);
		}
		await this.plannerRepository.reorder(teamId, ids);
	}

	private async get(userId: string, plannedOpponentId: string) {
		const record = await this.plannerRepository.findOne(userId, plannedOpponentId);
		if (!record) {
			throw notFound();
		}
		const formatId = await this.ownTeamFormat(userId, record.teamId);
		const [response] = await this.present(userId, record.teamId, formatId, [record]);
		if (!response) {
			throw notFound();
		}
		return response;
	}

	private async ownTeamFormat(userId: string, teamId: string) {
		const formatId = await this.plannerRepository.findOwnTeamFormat(userId, teamId);
		if (!formatId) {
			throw new NotFoundError('Team not found', 'TEAM_NOT_FOUND');
		}
		return formatId;
	}

	/** Every species exists, and rule 8 holds for the team's six. */
	private async assertValid(input: SavePlannedOpponent, teamId: string) {
		const speciesIds = [
			...input.opponentTeam.map((member) => member.speciesId),
			...input.plans.flatMap((plan) => [...plan.leads, ...plan.back]),
		];
		const [teamSpecies, known, baseSpecies] = await Promise.all([
			this.plannerRepository.findTeamSpecies(teamId),
			this.plannerRepository.findSpecies(speciesIds),
			this.plannerRepository.findBaseSpecies(),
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
		const problems = findPlanProblems(input, {
			teamSpecies,
			baseOf: (speciesId) => baseSpecies.get(speciesId) ?? speciesId,
			nameOf: (speciesId) => names.get(speciesId) ?? speciesId,
		});
		if (problems.length) {
			throw new BadRequestError(problems[0]?.message ?? 'Invalid plan', 'INVALID_PLAN', problems);
		}
	}

	/**
	 * Responses for planned opponents of one team: the archetypes each fits, and the team's
	 * matches against each (its own matches only, as in its statistics).
	 */
	private async present(
		userId: string,
		teamId: string,
		formatId: string,
		records: IPlannedOpponentRecord[]
	) {
		if (!records.length) {
			return [];
		}
		const outside = await this.teamFits.outsideMatchIds(userId, teamId);
		const [teamMatches, rules, baseSpecies, kinds] = await Promise.all([
			this.plannerRepository.findTeamMatches(userId, teamId, outside),
			this.plannerRepository.findArchetypeRules(userId, formatId),
			this.plannerRepository.findBaseSpecies(),
			this.plannerRepository.findSameAs(),
		]);
		const baseOf = (speciesId: string) => baseSpecies.get(speciesId) ?? speciesId;
		const dex = await this.plannerRepository.findMegaDex({
			baseOf,
			sameAs: (speciesId) => kinds.get(speciesId) ?? speciesId,
		});
		const speciesRecords = await this.plannerRepository.findSpecies(
			records.flatMap((record) => [
				...record.members.map((member) => member.speciesId),
				...record.plans.flatMap((plan) =>
					[plan.leadA, plan.leadB, plan.backA, plan.backB].filter((id) => id !== null)
				),
			])
		);
		const byId = new Map(speciesRecords.map((record) => [record.id, record]));
		const mon = (speciesId: string) => ({
			speciesId,
			name: byId.get(speciesId)?.name ?? speciesId,
			spriteId: byId.get(speciesId)?.spriteId ?? null,
		});
		const byArchetype = new Map(rules.map((rule) => [rule.id, rule]));

		return records.map((record) => {
			const six = record.members.map((member) => member.speciesId);
			const found = this.matchesAgainst(six, teamMatches, baseOf);
			const resultsOf = (confidence: PlannedMatch['confidence']) =>
				found
					.filter((entry) => entry.match.confidence === confidence)
					.flatMap((entry) => entry.gameResults);
			return toPlannedOpponentResponse(record, {
				mon,
				archetypes: scoreArchetypes(
					// A planned team has no games: its Megas are those its sheet holds the stones of.
					{ six, megas: findShownMegas({ members: record.members, megaEvolved: [] }, dex) },
					rules,
					dex
				).map(({ archetypeId }) => ({
					id: archetypeId,
					name: byArchetype.get(archetypeId)?.name ?? '',
					color: byArchetype.get(archetypeId)?.color ?? null,
				})),
				games: {
					confirmed: toWinRecord(resultsOf(MATCH_CONFIDENCE.Confirmed)),
					possible: toWinRecord(resultsOf(MATCH_CONFIDENCE.Possible)),
				},
				matches: found.map((entry) => entry.match),
			});
		});
	}

	/** The matches played against a six, confirmed or possible, latest first. */
	private matchesAgainst(
		six: string[],
		teamMatches: IPlannerMatchRecord[],
		baseOf: (speciesId: string) => string
	) {
		return teamMatches.flatMap((match) => {
			const fit = confidenceOf(six, match.six, baseOf);
			if (!fit) {
				return [];
			}
			const plannedMatch: PlannedMatch = {
				id: match.id,
				opponentName: match.opponentName,
				playedAt: match.playedAt.toISOString(),
				bestOf: match.bestOf,
				result: match.result,
				score: {
					wins: match.gameResults.filter((result) => result === 'WIN').length,
					losses: match.gameResults.filter((result) => result === 'LOSS').length,
				},
				replays: match.replays.map(({ gameNumber, id, password }) => ({
					gameNumber,
					url: replayUrl({ id, password }),
				})),
				...fit,
			};
			return [{ match: plannedMatch, gameResults: match.gameResults }];
		});
	}
}
