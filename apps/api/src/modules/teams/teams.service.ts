import { Inject, Injectable } from '@nestjs/common';
import type {
	DeleteTeamQuery,
	ImportTeam,
	ParsedPaste,
	ParsePaste,
	Team,
	TeamPage,
	TeamsQuery,
	UpdateTeam,
	UpdateTeamMember,
} from '@focus-sash/contracts';
import {
	HttpError,
	parsePokepasteId,
	parseTeamPaste,
	PasteParseError,
	rewritePasteSet,
	type IParsedTeamMember,
	type Pokepaste,
} from '@focus-sash/integrations';
import type { IClock } from '../../common/clock/Clock.interface';
import { CLOCK } from '../../common/clock/clock.provider';
import { BadGatewayError } from '../../common/errors/BadGatewayError';
import { BadRequestError } from '../../common/errors/BadRequestError';
import { ConflictError } from '../../common/errors/ConflictError';
import { NotFoundError } from '../../common/errors/NotFoundError';
import { ServiceUnavailableError } from '../../common/errors/ServiceUnavailableError';
import { ValidationError } from '../../common/errors/ValidationError';
import type { PasteSource } from './PasteSource.type';
import { toTeamResponse } from './teams.mapper';
import {
	findSpeciesClauseViolations,
	findUnknownSpecies,
	resolveTeamName,
	toStoredSpread,
} from './teams.rules';
import { PASTE_SOURCE, TEAMS_REPOSITORY } from './teams.tokens';
import type { ITeamsRepository } from './TeamsRepository.interface';

@Injectable()
export class TeamsService {
	constructor(
		@Inject(TEAMS_REPOSITORY) private readonly teamsRepository: ITeamsRepository,
		@Inject(PASTE_SOURCE) private readonly pasteSource: PasteSource,
		@Inject(CLOCK) private readonly clock: IClock
	) {}

	async list(userId: string, query: TeamsQuery): Promise<TeamPage> {
		const { items, total } = await this.teamsRepository.findPage(userId, query);
		return { items: items.map(toTeamResponse), page: query.page, pageSize: query.pageSize, total };
	}

	async get(userId: string, teamId: string): Promise<Team> {
		const found = await this.teamsRepository.findById(userId, teamId);
		if (!found) {
			throw new NotFoundError('Team not found', 'TEAM_NOT_FOUND');
		}
		return toTeamResponse(found);
	}

	/**
	 * Business rules: the format must exist, every species must be in the dex, the species clause
	 * holds, and the user's first team becomes the active one.
	 */
	async import(userId: string, input: ImportTeam): Promise<Team> {
		await this.assertFormatAvailable(input.formatId);

		const paste = input.pasteUrl ? await this.fetchPaste(input.pasteUrl) : null;
		const pasteText = paste?.paste ?? input.pasteText ?? '';
		const members = await this.outOfBattle(this.parse(pasteText));
		const known = await this.knownSpecies(members);
		const clashes = findSpeciesClauseViolations(known, members);
		if (clashes.length) {
			throw new BadRequestError(clashes.join('; '), 'SPECIES_CLAUSE');
		}

		const teamId = await this.teamsRepository.create(
			{
				userId,
				formatId: input.formatId,
				name: resolveTeamName(input.name, paste?.title),
				pasteUrl: input.pasteUrl ?? null,
				pasteText,
				isActive: !(await this.teamsRepository.hasActiveTeam(userId)),
			},
			members.map(({ speciesName: _speciesName, ...member }) => member)
		);
		return this.get(userId, teamId);
	}

	/**
	 * Reads a paste without saving a team, e.g. an opponent's open team sheet for match notes. Every
	 * species must be in the dex.
	 */
	async parsePaste(input: ParsePaste): Promise<ParsedPaste> {
		const paste = input.pasteUrl ? await this.fetchPaste(input.pasteUrl) : null;
		const members = await this.outOfBattle(this.parse(paste?.paste ?? input.pasteText ?? ''));
		const known = new Map((await this.knownSpecies(members)).map((record) => [record.id, record]));
		return {
			title: paste?.title ?? null,
			author: paste?.author.trim() || null,
			notes: paste?.notes.trim() || null,
			members: members.flatMap(({ speciesId, item, ability, nature, evs, moves }) => {
				const record = known.get(speciesId);
				return record
					? [
							{
								species: { id: record.id, name: record.name, spriteId: record.spriteId },
								item,
								ability,
								nature,
								evs,
								moves,
							},
						]
					: [];
			}),
		};
	}

	async update(userId: string, teamId: string, patch: UpdateTeam): Promise<Team> {
		if (patch.formatId) {
			await this.assertFormatAvailable(patch.formatId);
		}
		if (!(await this.teamsRepository.update(userId, teamId, patch))) {
			throw new NotFoundError('Team not found', 'TEAM_NOT_FOUND');
		}
		return this.get(userId, teamId);
	}

	/**
	 * Changes the stat alignment or Stat Points of one Pokémon (their limits are checked by the
	 * schema). The paste the team was imported from changes with it, so exports and the replay
	 * analysis read the new set too.
	 */
	async updateMember(
		userId: string,
		teamId: string,
		slot: number,
		input: UpdateTeamMember
	): Promise<Team> {
		const found = await this.teamsRepository.findById(userId, teamId);
		if (!found) {
			throw new NotFoundError('Team not found', 'TEAM_NOT_FOUND');
		}
		if (!found.members.some((member) => member.slot === slot)) {
			throw new NotFoundError(`The team has no Pokémon #${slot}`, 'TEAM_MEMBER_NOT_FOUND');
		}
		const change = {
			...(input.nature !== undefined && { nature: input.nature }),
			...(input.evs !== undefined && { evs: toStoredSpread(input.evs) }),
		};
		const { pasteText } = found.team;
		await this.teamsRepository.updateMember(
			teamId,
			slot,
			change,
			pasteText ? rewritePasteSet(pasteText, slot, change) : null
		);
		return this.get(userId, teamId);
	}

	/** Business rule: archived teams cannot be the active team. */
	async activate(userId: string, teamId: string): Promise<Team> {
		const team = await this.get(userId, teamId);
		if (team.archivedAt) {
			throw new ConflictError('Restore the team before making it active', 'TEAM_ARCHIVED');
		}
		await this.teamsRepository.activate(userId, teamId);
		return this.get(userId, teamId);
	}

	async archive(userId: string, teamId: string): Promise<Team> {
		await this.get(userId, teamId);
		await this.teamsRepository.setArchivedAt(userId, teamId, this.clock.now());
		return this.get(userId, teamId);
	}

	async restore(userId: string, teamId: string): Promise<Team> {
		await this.get(userId, teamId);
		await this.teamsRepository.setArchivedAt(userId, teamId, null);
		return this.get(userId, teamId);
	}

	/**
	 * Business rule 6: a team with matches does not disappear with its history by mistake. It is
	 * deleted with its matches only when asked for (`withMatches`), else `TEAM_HAS_MATCHES` and
	 * archiving keeps them.
	 */
	async delete(userId: string, teamId: string, { withMatches }: DeleteTeamQuery): Promise<void> {
		const team = await this.get(userId, teamId);
		const matches = await this.teamsRepository.countMatches(teamId);
		if (matches && !withMatches) {
			throw new ConflictError(
				`${team.name} has ${matches} match${matches === 1 ? '' : 'es'}: archive it to keep them, or delete it with them.`,
				'TEAM_HAS_MATCHES'
			);
		}
		if (!(await this.teamsRepository.delete(userId, teamId))) {
			throw new NotFoundError('Team not found', 'TEAM_NOT_FOUND');
		}
	}

	private async assertFormatAvailable(formatId: string) {
		if (!(await this.teamsRepository.isFormatAvailable(formatId))) {
			throw new ValidationError([
				{ location: 'body', field: 'formatId', message: 'Unknown format' },
			]);
		}
	}

	private async fetchPaste(pasteUrl: string): Promise<Pokepaste> {
		const pasteId = parsePokepasteId(pasteUrl);
		if (!pasteId) {
			throw new ValidationError([
				{ location: 'body', field: 'pasteUrl', message: 'Not a pokepast.es link' },
			]);
		}
		try {
			return await this.pasteSource(pasteId);
		} catch (error) {
			if (error instanceof HttpError && error.status === 404) {
				throw new BadRequestError('That pokepast.es paste does not exist', 'PASTE_NOT_FOUND');
			}
			throw new BadGatewayError('pokepast.es is not reachable right now');
		}
	}

	/**
	 * The paste's Pokémon as they are out of battle: a Mega form (Raichu-Mega-X, Meowstic-F-Mega) is
	 * the Pokémon that holds the stone, as teams keep them.
	 */
	private async outOfBattle(members: IParsedTeamMember[]) {
		const records = await this.teamsRepository.findSpeciesByIds(
			members.map((member) => member.speciesId)
		);
		const into = new Map(
			records.flatMap(({ id, outOfBattle }) => (outOfBattle ? [[id, outOfBattle] as const] : []))
		);
		return members.map((member) => ({
			...member,
			speciesId: into.get(member.speciesId) ?? member.speciesId,
		}));
	}

	/** The dex records of the paste's species; a species the dex does not know is refused. */
	private async knownSpecies(members: IParsedTeamMember[]) {
		const known = await this.teamsRepository.findSpeciesByIds(
			members.map((member) => member.speciesId)
		);
		const unknown = findUnknownSpecies(members, known);
		if (unknown.length && (await this.teamsRepository.countSpecies()) === 0) {
			throw new ServiceUnavailableError(
				'The species list has not been loaded yet. It syncs automatically when the API starts; an admin can also sync it from the admin panel.',
				'DEX_NOT_SYNCED'
			);
		}
		if (unknown.length) {
			throw new BadRequestError(
				`Unknown species: ${unknown.map((member) => member.speciesName).join(', ')}`,
				'UNKNOWN_SPECIES',
				unknown.map((member) => ({
					location: 'body',
					field: `members.${member.slot}`,
					message: `Unknown species "${member.speciesName}"`,
				}))
			);
		}
		return known;
	}

	private parse(pasteText: string): IParsedTeamMember[] {
		try {
			return parseTeamPaste(pasteText);
		} catch (error) {
			if (error instanceof PasteParseError) {
				throw new BadRequestError(error.message, 'INVALID_PASTE');
			}
			throw error;
		}
	}
}
