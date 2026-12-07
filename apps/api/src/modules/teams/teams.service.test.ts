import { HttpError, type Pokepaste } from '@focus-sash/integrations';
import { describe, expect, it, vi } from 'vitest';
import type { PasteUploader } from './PasteUploader.type';
import { TeamsService } from './teams.service';
import type {
	INewTeam,
	ITeamsRepository,
	ITeamWithMembers,
	NewTeamMember,
	SpeciesRecord,
} from './TeamsRepository.interface';

const NOW = new Date('2026-11-03T10:00:00.000Z');
const FORMAT = 'gen9championsvgc2026regmc';

const speciesRecord = (id: string, name: string, num: number): SpeciesRecord => ({
	id,
	num,
	name,
	baseSpecies: name,
	forme: null,
	types: ['Normal'],
	spriteId: id,
	isMega: false,
	sameAs: id,
	outOfBattle: null,
	isCosmetic: false,
	abilities: [],
	isNonstandard: null,
	updatedAt: NOW,
});

const DEX = [
	speciesRecord('incineroar', 'Incineroar', 727),
	speciesRecord('rillaboom', 'Rillaboom', 812),
	speciesRecord('ogerponwellspring', 'Ogerpon-Wellspring', 1017),
	speciesRecord('ogerponhearthflame', 'Ogerpon-Hearthflame', 1017),
	speciesRecord('raichu', 'Raichu', 26),
	{ ...speciesRecord('raichumegax', 'Raichu-Mega-X', 26), isMega: true, outOfBattle: 'raichu' },
	speciesRecord('meowsticf', 'Meowstic-F', 678),
	{
		...speciesRecord('meowsticfmega', 'Meowstic-F-Mega', 678),
		isMega: true,
		outOfBattle: 'meowsticf',
	},
];

/** A member as the repository reads it back. */
const toStoredMember = (
	teamId: string,
	entry: NewTeamMember
): ITeamWithMembers['members'][number] => ({
	teamId,
	slot: entry.slot,
	speciesId: entry.speciesId,
	nickname: entry.nickname ?? null,
	item: entry.item ?? null,
	itemSpriteNum: null,
	ability: entry.ability ?? null,
	nature: entry.nature ?? null,
	evs: entry.evs ?? null,
	ivs: entry.ivs ?? null,
	moves: entry.moves ?? [],
	species: DEX.find((record) => record.id === entry.speciesId) as SpeciesRecord,
});

/** In-memory repository holding one user's teams; `matchCounts` by team id. */
const createRepository = (dex: SpeciesRecord[] = DEX, matchCounts = new Map<string, number>()) => {
	const stored: ITeamWithMembers[] = [];
	const repository: ITeamsRepository = {
		findPage: () => Promise.resolve({ items: stored, total: stored.length }),
		findById: (_userId, teamId) =>
			Promise.resolve(stored.find(({ team }) => team.id === teamId) ?? null),
		hasActiveTeam: () => Promise.resolve(stored.some(({ team }) => team.isActive)),
		isFormatAvailable: (formatId) => Promise.resolve(formatId === FORMAT),
		findSpeciesByIds: (ids) => Promise.resolve(dex.filter((record) => ids.includes(record.id))),
		countSpecies: () => Promise.resolve(dex.length),
		create: (team: INewTeam, members: NewTeamMember[]) => {
			const id = `00000000-0000-4000-8000-00000000000${stored.length + 1}`;
			stored.push({
				team: { ...team, id, archivedAt: null, createdAt: NOW, updatedAt: NOW },
				members: members.map((entry) => toStoredMember(id, entry)),
			});
			return Promise.resolve(id);
		},
		update: () => Promise.resolve(true),
		setPaste: (teamId, change) => {
			const found = stored.find(({ team }) => team.id === teamId);
			if (found) {
				Object.assign(found.team, change);
			}
			return Promise.resolve();
		},
		replaceMembers: (teamId, members, change) => {
			const found = stored.find(({ team }) => team.id === teamId);
			if (found) {
				Object.assign(found.team, change);
				found.members = members.map((entry) => toStoredMember(teamId, entry));
			}
			return Promise.resolve();
		},
		updateMember: (teamId, slot, change, pasteText) => {
			const found = stored.find(({ team }) => team.id === teamId);
			const member = found?.members.find((entry) => entry.slot === slot);
			if (found && member) {
				Object.assign(member, change);
				found.team.pasteText = pasteText ?? found.team.pasteText;
			}
			return Promise.resolve();
		},
		activate: (_userId, teamId) => {
			stored.forEach(({ team }) => {
				// eslint-disable-next-line no-param-reassign -- test double mutating its own storage
				team.isActive = team.id === teamId;
			});
			return Promise.resolve();
		},
		setArchivedAt: (_userId, teamId, archivedAt) => {
			const found = stored.find(({ team }) => team.id === teamId);
			if (found) {
				found.team.archivedAt = archivedAt;
				found.team.isActive = archivedAt ? false : found.team.isActive;
			}
			return Promise.resolve();
		},
		countMatches: (teamId) => Promise.resolve(matchCounts.get(teamId) ?? 0),
		delete: (_userId, teamId) => {
			const index = stored.findIndex(({ team }) => team.id === teamId);
			stored.splice(index, 1);
			return Promise.resolve(index >= 0);
		},
	};
	return repository;
};

const createService = (
	pasteSource = vi.fn<(id: string) => Promise<Pokepaste>>(),
	repository = createRepository(),
	pasteUploader = vi.fn<PasteUploader>()
) => new TeamsService(repository, pasteSource, pasteUploader, { now: () => NOW });

const paste = (...species: string[]) =>
	species.map((name) => `${name}\nAbility: Intimidate\n- Protect\n`).join('\n');

describe('TeamsService.import', () => {
	it('makes the first team active and later ones inactive', async () => {
		const service = createService();

		const first = await service.import('u1', { formatId: FORMAT, pasteText: paste('Incineroar') });
		const second = await service.import('u1', { formatId: FORMAT, pasteText: paste('Rillaboom') });

		expect(first).toMatchObject({ isActive: true, name: 'Untitled team' });
		expect(first.members[0]?.species.name).toBe('Incineroar');
		expect(second.isActive).toBe(false);
	});

	it('keeps a Mega form of a paste as the Pokémon that holds its stone', async () => {
		const service = createService();
		const pasteText = [
			'Raichu-Mega-X @ Raichunite X\nAbility: Lightning Rod\n- Fake Out\n',
			'Meowstic-F-Mega @ Meowsticite\nAbility: Competitive\n- Psychic\n',
		].join('\n');

		const team = await service.import('u1', { formatId: FORMAT, pasteText });
		expect(team.members.map(({ species, item }) => [species.id, item])).toEqual([
			['raichu', 'Raichunite X'],
			['meowsticf', 'Meowsticite'],
		]);
		const parsed = await service.parsePaste({ pasteText });
		expect(parsed.members.map(({ species }) => species.id)).toEqual(['raichu', 'meowsticf']);
	});

	it('rejects unknown species, species clause violations and unknown formats', async () => {
		const service = createService();

		await expect(
			service.import('u1', { formatId: FORMAT, pasteText: paste('Incineroar', 'Fakemon') })
		).rejects.toMatchObject({ code: 'UNKNOWN_SPECIES', statusCode: 400 });
		await expect(
			service.import('u1', {
				formatId: FORMAT,
				pasteText: paste('Ogerpon-Wellspring', 'Ogerpon-Hearthflame'),
			})
		).rejects.toMatchObject({ code: 'SPECIES_CLAUSE' });
		await expect(
			service.import('u1', { formatId: 'gen1ou', pasteText: paste('Incineroar') })
		).rejects.toMatchObject({
			code: 'VALIDATION_ERROR',
		});
	});

	it('explains an empty dex instead of reporting every species as unknown', async () => {
		const service = createService(undefined, createRepository([]));

		await expect(
			service.import('u1', { formatId: FORMAT, pasteText: paste('Incineroar', 'Rillaboom') })
		).rejects.toMatchObject({ code: 'DEX_NOT_SYNCED', statusCode: 503 });
	});

	it('names the team after the pokepaste title and maps upstream failures', async () => {
		const pasteSource = vi.fn<(id: string) => Promise<Pokepaste>>((id) =>
			id === '0000000000000001'
				? Promise.resolve({ title: 'Sun Room', author: '', notes: '', paste: paste('Incineroar') })
				: Promise.reject(
						id === '0000000000000404' ? new HttpError('x', 404) : new TypeError('fetch failed')
					)
		);
		const service = createService(pasteSource);

		await expect(
			service.import('u1', { formatId: FORMAT, pasteUrl: 'https://pokepast.es/0000000000000001' })
		).resolves.toMatchObject({
			name: 'Sun Room',
			pasteUrl: 'https://pokepast.es/0000000000000001',
		});
		await expect(
			service.import('u1', { formatId: FORMAT, pasteUrl: 'https://pokepast.es/0000000000000404' })
		).rejects.toMatchObject({ code: 'PASTE_NOT_FOUND', statusCode: 400 });
		await expect(
			service.import('u1', { formatId: FORMAT, pasteUrl: 'https://pokepast.es/0000000000000500' })
		).rejects.toMatchObject({ code: 'UPSTREAM_UNAVAILABLE', statusCode: 502 });
	});

	it('rejects a paste that cannot be parsed', async () => {
		const service = createService();
		const sevenMons = paste(
			'Incineroar',
			'Rillaboom',
			'Incineroar',
			'Rillaboom',
			'Incineroar',
			'Rillaboom',
			'Incineroar'
		);

		await expect(
			service.import('u1', { formatId: FORMAT, pasteText: sevenMons })
		).rejects.toMatchObject({
			code: 'INVALID_PASTE',
		});
	});
});

describe('TeamsService.updateMember', () => {
	it('changes the nature and Stat Points of one Pokémon, and the team’s paste with it', async () => {
		const repository = createRepository();
		const service = createService(undefined, repository);
		const team = await service.import('u1', {
			formatId: FORMAT,
			pasteText: paste('Incineroar', 'Rillaboom'),
		});

		const updated = await service.updateMember('u1', team.id, 2, {
			nature: 'Adamant',
			evs: { hp: 32, atk: 32, def: 0, spa: 0, spd: 0, spe: 2 },
		});

		expect(updated.members[1]).toMatchObject({
			nature: 'Adamant',
			evs: { hp: 32, atk: 32, spe: 2 },
		});
		expect(updated.members[0]).toMatchObject({ nature: null, evs: null });
		const pasteText = (await repository.findById('u1', team.id))?.team.pasteText;
		expect(pasteText).toContain('Adamant Nature');
		expect(pasteText).toContain('EVs: 32 HP / 32 Atk / 2 Spe');
	});

	it('refuses a team or a Pokémon the user does not have', async () => {
		const service = createService();
		const team = await service.import('u1', { formatId: FORMAT, pasteText: paste('Incineroar') });

		await expect(service.updateMember('u1', team.id, 2, { nature: 'Bold' })).rejects.toMatchObject({
			code: 'TEAM_MEMBER_NOT_FOUND',
			statusCode: 404,
		});
		await expect(
			service.updateMember('u1', '00000000-0000-4000-8000-000000000009', 1, { nature: 'Bold' })
		).rejects.toMatchObject({ code: 'TEAM_NOT_FOUND' });
	});
});

describe('TeamsService.uploadPaste', () => {
	const SET =
		'Incineroar @ Sitrus Berry\nAbility: Intimidate\nEVs: 32 HP / 32 SpD\nCareful Nature\n- Fake Out\n';
	const NEW_PASTE = 'https://pokepast.es/00000000000000ff';

	it('uploads a closed team sheet with every set and makes it the team’s link', async () => {
		const pasteUploader = vi.fn<PasteUploader>(() => Promise.resolve(NEW_PASTE));
		const service = createService(undefined, undefined, pasteUploader);
		const team = await service.import('u1', { name: 'Sun', formatId: FORMAT, pasteText: SET });

		await expect(service.uploadPaste('u1', team.id, { sheet: 'closed' })).resolves.toEqual({
			url: NEW_PASTE,
		});

		expect(pasteUploader).toHaveBeenCalledWith({
			paste: SET,
			title: 'Sun',
			author: undefined,
			notes: `Format: ${FORMAT}`,
		});
		expect((await service.get('u1', team.id)).pasteUrl).toBe(NEW_PASTE);
	});

	it('uploads an open team sheet without spreads and keeps the team’s link', async () => {
		const pasteUploader = vi.fn<PasteUploader>(() => Promise.resolve(NEW_PASTE));
		const service = createService(undefined, undefined, pasteUploader);
		const team = await service.import('u1', { name: 'Sun', formatId: FORMAT, pasteText: SET });

		await service.uploadPaste('u1', team.id, { sheet: 'open', author: 'ash' });

		const upload = pasteUploader.mock.calls[0]?.[0];
		expect(upload).toMatchObject({ title: 'Sun (OTS)', author: 'ash' });
		expect(upload?.paste).toContain('Incineroar @ Sitrus Berry');
		expect(upload?.paste).toContain('Careful Nature');
		expect(upload?.paste).not.toContain('EVs:');
		expect((await service.get('u1', team.id)).pasteUrl).toBeNull();
	});

	it('answers 502 when pokepast.es does not take the paste, and 404 for another team', async () => {
		const pasteUploader = vi.fn<PasteUploader>(() =>
			Promise.reject(new HttpError('https://pokepast.es/create', 500))
		);
		const service = createService(undefined, undefined, pasteUploader);
		const team = await service.import('u1', { formatId: FORMAT, pasteText: SET });

		await expect(service.uploadPaste('u1', team.id, { sheet: 'closed' })).rejects.toMatchObject({
			code: 'UPSTREAM_UNAVAILABLE',
			statusCode: 502,
		});
		expect((await service.get('u1', team.id)).pasteUrl).toBeNull();
		await expect(
			service.uploadPaste('u1', '00000000-0000-4000-8000-000000000009', { sheet: 'open' })
		).rejects.toMatchObject({ code: 'TEAM_NOT_FOUND' });
	});
});

describe('TeamsService paste link', () => {
	const LINK = 'https://pokepast.es/0000000000000001';
	const OTHER_LINK = 'https://pokepast.es/0000000000000002';
	const pasteSource = vi.fn<(id: string) => Promise<Pokepaste>>((id) =>
		Promise.resolve({
			title: 'Sun Room',
			author: '',
			notes: '',
			paste: id.endsWith('1') ? paste('Incineroar', 'Rillaboom') : paste('Raichu'),
		})
	);

	it('shows a linked team as changed once a set changes, until it is uploaded again', async () => {
		const pasteUploader = vi.fn<PasteUploader>(() => Promise.resolve(OTHER_LINK));
		const service = createService(pasteSource, undefined, pasteUploader);
		const team = await service.import('u1', { formatId: FORMAT, pasteUrl: LINK });
		expect(team).toMatchObject({ pasteUrl: LINK, pasteChanged: false });

		const changed = await service.updateMember('u1', team.id, 1, { nature: 'Careful' });
		expect(changed).toMatchObject({ pasteUrl: LINK, pasteChanged: true });
		expect(changed.pasteText).toContain('Careful Nature');

		await service.uploadPaste('u1', team.id, { sheet: 'closed' });
		expect(await service.get('u1', team.id)).toMatchObject({
			pasteUrl: OTHER_LINK,
			pasteChanged: false,
		});
	});

	it('never shows a team without a link as changed', async () => {
		const service = createService();
		const team = await service.import('u1', { formatId: FORMAT, pasteText: paste('Incineroar') });

		const changed = await service.updateMember('u1', team.id, 1, { nature: 'Careful' });
		expect(changed).toMatchObject({ pasteUrl: null, pasteChanged: false });
	});

	it('replaces the six from another link, which becomes the team’s link', async () => {
		const service = createService(pasteSource);
		const team = await service.import('u1', { name: 'Mine', formatId: FORMAT, pasteUrl: LINK });

		const replaced = await service.replacePaste('u1', team.id, { pasteUrl: OTHER_LINK });

		expect(replaced).toMatchObject({ name: 'Mine', pasteUrl: OTHER_LINK, pasteChanged: false });
		expect(replaced.members.map((member) => member.species.id)).toEqual(['raichu']);
	});

	it('replaces the six from export text and keeps the link, now changed', async () => {
		const service = createService(pasteSource);
		const team = await service.import('u1', { formatId: FORMAT, pasteUrl: LINK });

		const replaced = await service.replacePaste('u1', team.id, { pasteText: paste('Raichu') });

		expect(replaced).toMatchObject({ pasteUrl: LINK, pasteChanged: true });
		expect(replaced.members.map((member) => member.species.id)).toEqual(['raichu']);
		await expect(
			service.replacePaste('u1', team.id, {
				pasteText: paste('Ogerpon-Wellspring', 'Ogerpon-Hearthflame'),
			})
		).rejects.toMatchObject({ code: 'SPECIES_CLAUSE' });
		await expect(
			service.replacePaste('u1', '00000000-0000-4000-8000-000000000009', { pasteText: 'Raichu' })
		).rejects.toMatchObject({ code: 'TEAM_NOT_FOUND' });
	});
});

describe('TeamsService.activate', () => {
	it('switches the active team and refuses archived teams', async () => {
		const service = createService();
		const first = await service.import('u1', { formatId: FORMAT, pasteText: paste('Incineroar') });
		const second = await service.import('u1', { formatId: FORMAT, pasteText: paste('Rillaboom') });

		await service.activate('u1', second.id);
		expect((await service.get('u1', first.id)).isActive).toBe(false);
		expect((await service.get('u1', second.id)).isActive).toBe(true);

		await service.archive('u1', first.id);
		await expect(service.activate('u1', first.id)).rejects.toMatchObject({
			code: 'TEAM_ARCHIVED',
			statusCode: 409,
		});
	});
});

describe('TeamsService.delete', () => {
	it('deletes a team with matches only with them, when asked for (rule 6)', async () => {
		const matchCounts = new Map<string, number>();
		const service = createService(undefined, createRepository(DEX, matchCounts));
		const team = await service.import('u1', {
			name: 'Sand',
			formatId: FORMAT,
			pasteText: paste('Incineroar'),
		});
		matchCounts.set(team.id, 12);

		await expect(service.delete('u1', team.id, { withMatches: false })).rejects.toMatchObject({
			code: 'TEAM_HAS_MATCHES',
			statusCode: 409,
			message: 'Sand has 12 matches: archive it to keep them, or delete it with them.',
		});
		await service.delete('u1', team.id, { withMatches: true });
		await expect(service.get('u1', team.id)).rejects.toMatchObject({ code: 'TEAM_NOT_FOUND' });
	});

	it('deletes a team without matches at once', async () => {
		const service = createService();
		const team = await service.import('u1', { formatId: FORMAT, pasteText: paste('Rillaboom') });

		await service.delete('u1', team.id, { withMatches: false });
		await expect(service.delete('u1', team.id, { withMatches: true })).rejects.toMatchObject({
			code: 'TEAM_NOT_FOUND',
		});
	});
});
