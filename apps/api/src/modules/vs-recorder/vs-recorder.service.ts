import { Inject, Injectable } from '@nestjs/common';
import {
	PLAYER_PLATFORM,
	regulationCode,
	TEAM_NAME_MAX_LENGTH,
	type ImportVsRecorder,
	type Team,
	type VsRecorderExport,
	type VsRecorderImport,
} from '@focus-sash/contracts';
import { HttpError, toId } from '@focus-sash/integrations';
import { CLOCK } from '../../common/clock/clock.provider';
import type { IClock } from '../../common/clock/Clock.interface';
import { AppError } from '../../common/errors/AppError';
import { BadGatewayError } from '../../common/errors/BadGatewayError';
import { BadRequestError } from '../../common/errors/BadRequestError';
import { ConflictError } from '../../common/errors/ConflictError';
import { NotFoundError } from '../../common/errors/NotFoundError';
import { AliasesService } from '../aliases/aliases.service';
import { ImportsService } from '../imports/imports.service';
import { TeamFitsService } from '../matches/team-fits.service';
import { PlannerService } from '../planner/planner.service';
import { TeamsService } from '../teams/teams.service';
import { toPlannedOpponentInput } from './toPlannedOpponentInput';
import { toReplayImport } from './toReplayImport';
import { toVsRecorderExport } from './toVsRecorderExport';
import { VS_RECORDER_REPOSITORY, VS_RECORDER_SOURCE } from './vs-recorder.tokens';
import type { IVsRecorderRepository } from './VsRecorderRepository.interface';
import type { IVsRecorderSource } from './VsRecorderSource.interface';

/** Opponent plans one import adds: each pokepaste is fetched while the request waits. */
export const MAX_PLANS_PER_IMPORT = 50;

const plural = (count: number, one: string, many: string) => `${count} ${count === 1 ? one : many}`;

/** Teams in VS Recorder's export format, to move them between the two apps. */
@Injectable()
export class VsRecorderService {
	constructor(
		@Inject(VS_RECORDER_REPOSITORY) private readonly vsRecorderRepository: IVsRecorderRepository,
		@Inject(VS_RECORDER_SOURCE) private readonly vsRecorder: IVsRecorderSource,
		private readonly teamFits: TeamFitsService,
		private readonly teams: TeamsService,
		private readonly planner: PlannerService,
		private readonly aliases: AliasesService,
		private readonly imports: ImportsService,
		@Inject(CLOCK) private readonly clock: IClock
	) {}

	/**
	 * The user's team as VS Recorder exports one: its replays (the matches filed outside it left
	 * out, as from its games), Bo3 sets and pasted planned opponents.
	 */
	async exportTeam(userId: string, teamId: string): Promise<VsRecorderExport> {
		const team = await this.vsRecorderRepository.findTeam(userId, teamId);
		if (!team) {
			throw new NotFoundError('Team not found', 'TEAM_NOT_FOUND');
		}
		const outside = await this.teamFits.outsideMatchIds(userId, teamId);
		const [showdownNames, games, plans] = await Promise.all([
			this.vsRecorderRepository.findShowdownNames(userId),
			this.vsRecorderRepository.findReplayGames(userId, teamId, outside),
			this.vsRecorderRepository.findPastedPlans(teamId),
		]);
		const tags = await this.vsRecorderRepository.findTagNames([
			...new Set(games.filter((game) => game.bestOf === 3).map((game) => game.matchId)),
		]);
		return toVsRecorderExport({
			team,
			showdownNames,
			games,
			tags,
			plans,
			exportedAt: this.clock.now(),
		});
	}

	/**
	 * Brings a VS Recorder team over: into a new team from its pokepaste (in the format of its
	 * regulation, or the one given) or into one of the user's teams. Its Showdown names become the
	 * user's, its opponent plans planned opponents, and its replays a replay import that files
	 * their notes and tags with the games. What cannot come over is reported as a warning.
	 */
	async importTeam(userId: string, input: ImportVsRecorder): Promise<VsRecorderImport> {
		const data = input.export ?? (await this.fromCode(input.code ?? ''));
		const warnings: string[] = [];
		const replays = toReplayImport(data);
		if (replays.invalid) {
			warnings.push(`${plural(replays.invalid, 'link is', 'links are')} not a Showdown replay`);
		}
		const team = input.teamId
			? await this.chosenTeam(userId, input.teamId)
			: await this.newTeam(userId, data, input.formatId);
		await this.addShowdownNames(userId, data.team.showdownUsernames, warnings);
		const plannedOpponents = await this.addPlannedOpponents(userId, team, data, warnings);
		const job = replays.urls.length
			? await this.imports.importReplays(
					userId,
					{ teamId: team.id, urls: replays.urls },
					replays.notes
				)
			: null;
		return { team: { id: team.id, name: team.name }, job, plannedOpponents, warnings };
	}

	private async fromCode(code: string) {
		try {
			return await this.vsRecorder.exportByCode(code);
		} catch (error) {
			if (error instanceof HttpError && (error.status === 400 || error.status === 404)) {
				throw new NotFoundError(
					'No VS Recorder team is shared under this code',
					'VS_RECORDER_CODE_NOT_FOUND'
				);
			}
			throw new BadGatewayError('VS Recorder could not be reached', 'VS_RECORDER_UNAVAILABLE');
		}
	}

	private async chosenTeam(userId: string, teamId: string) {
		const team = await this.teams.get(userId, teamId);
		if (team.archivedAt) {
			throw new ConflictError('Restore the team before importing into it.', 'TEAM_ARCHIVED');
		}
		return team;
	}

	private async newTeam(userId: string, data: VsRecorderExport, formatId?: string) {
		const pasteUrl = data.team.pokepaste;
		if (!pasteUrl) {
			throw new BadRequestError(
				'The export has no pokepaste link: pick one of your teams to import it into.',
				'NO_TEAM_PASTE'
			);
		}
		const regulation = regulationCode(data.team.regulation);
		const found = regulation
			? await this.vsRecorderRepository.findFormatOfRegulation(regulation)
			: null;
		const format = formatId ?? found;
		if (!format) {
			throw new BadRequestError(
				`Pick the format: ${data.team.regulation ?? 'the export names no regulation'} is not one of the app's.`,
				'UNSUPPORTED_FORMAT'
			);
		}
		return this.teams.import(userId, {
			name: data.team.name.slice(0, TEAM_NAME_MAX_LENGTH),
			formatId: format,
			pasteUrl,
		});
	}

	/** Adds the export's Showdown names the user does not have yet. */
	private async addShowdownNames(userId: string, names: string[], warnings: string[]) {
		const known = new Set(
			(await this.aliases.list(userId))
				.filter((alias) => alias.platform === PLAYER_PLATFORM.Showdown)
				.map((alias) => toId(alias.handle))
		);
		const fresh = [...new Map(names.map((name) => [toId(name), name.trim()])).entries()].filter(
			([id, name]) => id && name && !known.has(id)
		);
		for (const [, handle] of fresh) {
			try {
				// eslint-disable-next-line no-await-in-loop -- a few names, each checked against the limit
				await this.aliases.create(userId, { platform: PLAYER_PLATFORM.Showdown, handle });
			} catch (error) {
				if (!(error instanceof AppError)) {
					throw error;
				}
				warnings.push(`Showdown name "${handle}" was not added: ${error.message}`);
			}
		}
	}

	/**
	 * The first opponent plans with a pokepaste, as planned opponents of the team; returns how many.
	 */
	private async addPlannedOpponents(
		userId: string,
		team: Team,
		{ opponentPlans }: VsRecorderExport,
		warnings: string[]
	) {
		const teamSpecies = team.members.map((member) => member.species.id);
		let added = 0;
		const tooMany = opponentPlans.length - MAX_PLANS_PER_IMPORT;
		if (tooMany > 0) {
			warnings.push(
				`Only the first ${MAX_PLANS_PER_IMPORT} opponent plans are imported at once: ${tooMany} left out`
			);
		}
		for (const [index, plan] of opponentPlans.slice(0, MAX_PLANS_PER_IMPORT).entries()) {
			const label = `Opponent plan ${index + 1}`;
			const { pokepaste } = plan;
			if (!pokepaste) {
				warnings.push(`${label} has no pokepaste: left out`);
				continue;
			}
			try {
				// eslint-disable-next-line no-await-in-loop -- one paste at a time, as the planner orders them
				const paste = await this.teams.parsePaste({ pasteUrl: pokepaste });
				if (!paste.members.length) {
					warnings.push(`${label}: its pokepaste holds no Pokémon of the dex, left out`);
					continue;
				}
				const { input, leftOut } = toPlannedOpponentInput(
					{ ...plan, pokepaste },
					paste,
					teamSpecies,
					label
				);
				// eslint-disable-next-line no-await-in-loop -- planned opponents keep the export's order
				await this.planner.create(userId, { ...input, teamId: team.id });
				added += 1;
				if (leftOut) {
					warnings.push(
						`${input.name}: ${plural(leftOut, 'plan uses', 'plans use')} Pokémon outside your team, left out`
					);
				}
			} catch (error) {
				if (!(error instanceof AppError)) {
					throw error;
				}
				warnings.push(`${label} was not added: ${error.message}`);
			}
		}
		return added;
	}
}
