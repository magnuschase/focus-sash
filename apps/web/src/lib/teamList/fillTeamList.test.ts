import { readFile } from 'node:fs/promises';
import path from 'node:path';
import { PDFDocument, PDFRawStream, decodePDFRawStream } from 'pdf-lib';
import { afterEach, beforeAll, describe, expect, it, vi } from 'vitest';
import type { TeamListFormValues } from '@/lib/schemas/teamList/teamListForm.schema';
import { fillTeamList } from './fillTeamList';
import type { ITeamListPokemon } from './TeamListPokemon.interface';

const ASSETS = path.resolve(import.meta.dirname, '../../../public/team-list');

const VALUES: TeamListFormValues = {
	playerName: 'Zoë Żółć',
	trainerName: 'Zoë',
	battleTeam: '1',
	switchName: 'zoe',
	playerId: '1234567',
	birthDate: '2000-12-31',
	supportId: 'ABCD1234',
	division: 'masters',
	pages: 'both',
};

const TEAM: ITeamListPokemon[] = Array.from({ length: 6 }, () => ({
	name: 'Charizard',
	statAlignment: 'Timid',
	ability: 'Blaze',
	item: 'Charizardite Y',
	moves: ['Heat Wave', 'Solar Beam', 'Weather Ball', 'Protect'],
	stats: [155, 93, 98, 161, 105, 167],
}));

const decode = (stream: PDFRawStream) => Buffer.from(decodePDFRawStream(stream).decode());

describe('fillTeamList', () => {
	let assets: Parameters<typeof fillTeamList>[0];

	beforeAll(async () => {
		const [form, font] = await Promise.all([
			readFile(path.join(ASSETS, 'team-list.pdf')),
			readFile(path.join(ASSETS, 'IBMPlexSans-Regular.ttf')),
		]);
		assets = { form, font };
	});

	afterEach(() => {
		vi.useRealTimers();
	});

	it('fills in both pages of the official form, Polish letters included', async () => {
		const { pdf, unwritten } = await fillTeamList(assets, VALUES, TEAM);

		expect(unwritten).toEqual([]);
		const document = await PDFDocument.load(pdf);
		expect(document.getPageCount()).toBe(2);
		// The font goes in whole: pdf-lib's subsets of some fonts lose letters, which print as gaps.
		const fonts = document.context
			.enumerateIndirectObjects()
			.flatMap(([, object]) => (object instanceof PDFRawStream ? [decode(object)] : []));
		expect(fonts.some((content) => content.equals(assets.font as Buffer))).toBe(true);
	});

	it('makes a single page, without what only the other one says', async () => {
		// A PDF says when it was saved, so two of them are the same only when the clock stands still.
		vi.useFakeTimers({ now: new Date('2026-01-01T12:00:00Z'), toFake: ['Date'] });
		const opponents = { ...VALUES, pages: 'opponents' } as const;
		const { pdf } = await fillTeamList(assets, opponents, TEAM);
		const withoutDetails = await fillTeamList(
			assets,
			{ ...opponents, playerId: '', birthDate: '', supportId: '' },
			TEAM.map((pokemon) => ({ ...pokemon, stats: null }))
		);

		expect((await PDFDocument.load(pdf)).getPageCount()).toBe(1);
		expect(Buffer.from(pdf).equals(withoutDetails.pdf)).toBe(true);
	});

	it('leaves out and reports what the font cannot write', async () => {
		const { unwritten } = await fillTeamList(assets, { ...VALUES, trainerName: 'サトシ' }, TEAM);

		expect(unwritten).toEqual(['サトシ']);
	});
});
