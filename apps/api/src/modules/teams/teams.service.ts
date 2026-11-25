import { Inject, Injectable } from '@nestjs/common';
import {
	TEAM_SHEET,
	type DeleteTeamQuery,
	type ImportTeam,
	type ParsedPaste,
	type ParsePaste,
	type PokepasteUpload,
	type ReplaceTeamPaste,
	type Team,
	type TeamPage,
	type TeamsQuery,
	type UpdateTeam,
	type UpdateTeamMember,
	type UploadPokepaste,
} from '@focus-sash/contracts';
import {
	HttpError,
	parsePokepasteId,
	parseTeamPaste,
	PasteParseError,
	rewritePasteSet,
	toOpenTeamSheet,
	type IParsedTeamMember,
	type IPokepasteUpload,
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
import type { PasteUploader } from './PasteUploader.type';
import { toTeamResponse } from './teams.mapper';
import {
	findSpeciesClauseViolations,
	findUnknownSpecies,
	resolveTeamName,
	toStoredSpread,
} from './teams.rules';
import { PASTE_SOURCE, PASTE_UPLOADER, TEAMS_REPOSITORY } from './teams.tokens';
import type { ITeamsRepository, NewTeamMember } from './TeamsRepository.interface';

@Injectable()
export class TeamsService {
	constructor(
		@Inject(TEAMS_REPOSITORY) private readonly teamsRepository: ITeamsRepository,
		@Inject(PASTE_SOURCE) private readonly pasteSource: PasteSource,
		@Inject(PASTE_UPLOADER) private readonly pasteUploader: PasteUploader,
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
		const members = await this.readSix(pasteText);

		const teamId = await this.teamsRepository.create(
			{
				userId,
				formatId: input.formatId,
				name: resolveTeamName(input.name, paste?.title),
				pasteUrl: input.pasteUrl ?? null,
				pasteText,
				linkedPasteText: paste?.paste ?? null,
				isActive: !(await this.teamsRepository.hasActiveTeam(userId)),
			},
			members
		);
		return this.get(userId, teamId);
	}

	/**
	 * Reads the team's six again from another paste, by the rules of an import. From a pokepast.es
	 * link, which becomes the team's link; from export text, the link stays and the team shows as
	 * changed since it. Matches stay under the team; the ones whose six it no longer is are left out
	 * of its statistics, as for any team.
	 */
	async replacePaste(userId: string, teamId: string, input: ReplaceTeamPaste): Promise<Team> {
		await this.get(userId, teamId);
		const paste = input.pasteUrl ? await this.fetchPaste(input.pasteUrl) : null;
		const pasteText = paste?.paste ?? input.pasteText ?? '';
		const members = await this.readSix(pasteText);
		await this.teamsRepository.replaceMembers(
			teamId,
			members,
			paste
				? { pasteUrl: input.pasteUrl ?? null, pasteText, linkedPasteText: pasteText }
				: { pasteText }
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

	/**
	 * Uploads the team's paste to pokepast.es. A closed team sheet has every set as it is now and
	 * becomes the team's link, so the VS Recorder export carries the changed sets too. An open one,
	 * without natures, Stat Points and IVs, is for opponents and leaves the team's link as it was.
	 */
	async uploadPaste(
		userId: string,
		teamId: string,
		{ sheet, title, author }: UploadPokepaste
	): Promise<PokepasteUpload> {
		const found = await this.teamsRepository.findById(userId, teamId);
		if (!found) {
			throw new NotFoundError('Team not found', 'TEAM_NOT_FOUND');
		}
		const { name, formatId, pasteText } = found.team;
		if (!pasteText) {
			throw new ConflictError('The team has no paste to upload', 'TEAM_HAS_NO_PASTE');
		}
		const isOpen = sheet === TEAM_SHEET.Open;
		const url = await this.createPaste({
			paste: isOpen ? toOpenTeamSheet(pasteText) : pasteText,
			title: title ?? (isOpen ? `${name} (OTS)` : name),
			author,
			// As Showdown's teambuilder notes it: pokepast.es shows it under the author.
			notes: `Format: ${formatId}`,
		});
		if (!isOpen) {
			await this.teamsRepository.setPaste(teamId, { pasteUrl: url, linkedPasteText: pasteText });
		}
		return { url };
	}

	/** Creates a paste on pokepast.es and returns its link; 502 when pokepast.es does not take it. */
	createPaste(upload: IPokepasteUpload): Promise<string> {
		return this.pasteUploader(upload).catch(() => {
			throw new BadGatewayError('pokepast.es did not take the paste. Try again later.');
		});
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
	 * The paste's six as a team keeps them. Business rules: every species is in the dex and the
	 * species clause holds.
	 */
	private async readSix(pasteText: string): Promise<NewTeamMember[]> {
		const members = await this.outOfBattle(this.parse(pasteText));
		const known = await this.knownSpecies(members);
		const clashes = findSpeciesClauseViolations(known, members);
		if (clashes.length) {
			throw new BadRequestError(clashes.join('; '), 'SPECIES_CLAUSE');
		}
		return members.map(({ speciesName: _speciesName, ...member }) => member);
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
