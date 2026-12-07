import fontkit from '@pdf-lib/fontkit';
import { PDFDocument, type PDFFont, type PDFPage } from 'pdf-lib';
import type { TeamListFormValues } from '@/lib/schemas/teamList/teamListForm.schema';
import { TEAM_LIST_LAYOUT as LAYOUT } from './teamListLayout';
import { TEAM_LIST_PAGES } from './TeamListPages.enum';
import type { ITeamListPokemon } from './TeamListPokemon.interface';

const TEXT_SIZE = 13;
const DETAIL_SIZE = 12;
const STAT_SIZE = 12;
/** Half the height of the font's capitals, to centre text on a line. */
const HALF_CAPITAL = 0.35;
/** How far the details stand above their line. */
const ABOVE_LINE = 3.5;
/** A stat stands a little lower than the middle of its box, clear of the box's label. */
const STAT_DROP = 2;

type PageKind = typeof TEAM_LIST_PAGES.Staff | typeof TEAM_LIST_PAGES.Opponents;

interface ITextPlace {
	x: number;
	/** The text's baseline, from the top of the page. */
	baseline: number;
	size: number;
	/** Longer text gets smaller to fit. */
	width: number;
	centred?: boolean;
}

/** Writes on a page of the form, and keeps the texts the font has no letters for. */
const createWriter = (page: PDFPage, font: PDFFont, unwritten: Set<string>) => {
	const letters = new Set(font.getCharacterSet());
	return (text: string, { x, baseline, size, width, centred = false }: ITextPlace) => {
		if (!text) {
			return;
		}
		if ([...text].some((letter) => !letters.has(letter.codePointAt(0) ?? 0))) {
			unwritten.add(text);
			return;
		}
		const fitting = Math.min(size, (size * width) / font.widthOfTextAtSize(text, size));
		page.drawText(text, {
			x: centred ? x - font.widthOfTextAtSize(text, fitting) / 2 : x,
			y: page.getHeight() - baseline,
			size: fitting,
			font,
		});
	};
};

type Writer = ReturnType<typeof createWriter>;

const writeDetails = (write: Writer, kind: PageKind, values: TeamListFormValues) => {
	const { detailLines, divisionMiddles } = LAYOUT[kind];
	const writeLine = (text: string, side: keyof typeof LAYOUT.details, line: number) =>
		write(text, {
			...LAYOUT.details[side],
			baseline: (detailLines[line] ?? 0) - ABOVE_LINE,
			size: DETAIL_SIZE,
		});

	[values.playerName, values.trainerName, values.battleTeam, values.switchName].forEach(
		(text, line) => writeLine(text, 'left', line)
	);
	write('X', {
		x: LAYOUT.divisions[values.division],
		baseline: divisionMiddles[values.division] + DETAIL_SIZE * HALF_CAPITAL,
		size: DETAIL_SIZE,
		width: DETAIL_SIZE,
		centred: true,
	});
	// Opponents get to see neither the player's ids nor their date of birth.
	if (kind === TEAM_LIST_PAGES.Opponents) {
		return;
	}
	writeLine(values.playerId, 'right', 1);
	writeLine(values.supportId, 'right', 3);
	const [year = '', month = '', day = ''] = values.birthDate.split('-');
	[month, day, year].forEach((text, index) =>
		write(text, {
			x: LAYOUT.birthDate[index] ?? 0,
			baseline: detailLines[2] - ABOVE_LINE,
			size: DETAIL_SIZE,
			width: 40,
			centred: true,
		})
	);
};

const writePokemon = (write: Writer, kind: PageKind, pokemon: ITeamListPokemon, slot: number) => {
	const left = LAYOUT.columns[slot % 2] ?? 0;
	const lines = LAYOUT[kind].rowLines[Math.floor(slot / 2)] ?? [];
	const middleOf = (row: number) => ((lines[row] ?? 0) + (lines[row + 1] ?? 0)) / 2;
	const { name, statAlignment, ability, item, moves, stats } = pokemon;
	const { start, end, endBesideStats } = LAYOUT.value;

	[name, statAlignment, ability, item, ...moves.slice(0, 4)].forEach((text, row) =>
		write(text, {
			x: left + start,
			baseline: middleOf(row) + TEXT_SIZE * HALF_CAPITAL,
			size: TEXT_SIZE,
			width: (kind === TEAM_LIST_PAGES.Staff && row > 1 ? endBesideStats : end) - start,
		})
	);
	if (kind === TEAM_LIST_PAGES.Staff) {
		stats?.forEach((stat, index) =>
			write(String(stat), {
				x: left + LAYOUT.stat,
				// The stats stand beside the rows from the ability on.
				baseline: middleOf(index + 2) + STAT_SIZE * HALF_CAPITAL + STAT_DROP,
				size: STAT_SIZE,
				width: 30,
				centred: true,
			})
		);
	}
};

/**
 * Fills in the official team list. `unwritten` has the texts the font has no letters for (e.g. a
 * Japanese trainer name): their place stays empty, to write them in by hand.
 */
export const fillTeamList = async (
	{ form, font: fontFile }: { form: ArrayBuffer | Uint8Array; font: ArrayBuffer | Uint8Array },
	values: TeamListFormValues,
	team: ITeamListPokemon[]
) => {
	const document = await PDFDocument.load(form);
	document.registerFontkit(fontkit);
	// The whole font: pdf-lib's subsets of some fonts lose letters. Without ligatures, so the text can be
	// searched and copied letter by letter.
	const font = await document.embedFont(fontFile, { subset: false, features: { liga: false } });
	const unwritten = new Set<string>();

	// A page left out is never written on: what it would say must not stay in the file.
	const kinds = [TEAM_LIST_PAGES.Staff, TEAM_LIST_PAGES.Opponents] as const;
	document.getPages().forEach((page, index) => {
		const kind = kinds[index];
		if (!kind || (values.pages !== TEAM_LIST_PAGES.Both && values.pages !== kind)) {
			return;
		}
		const write = createWriter(page, font, unwritten);
		writeDetails(write, kind, values);
		team.slice(0, 6).forEach((pokemon, slot) => writePokemon(write, kind, pokemon, slot));
	});
	if (values.pages !== TEAM_LIST_PAGES.Both) {
		document.removePage(values.pages === TEAM_LIST_PAGES.Staff ? 1 : 0);
	}
	return { pdf: await document.save(), unwritten: [...unwritten] };
};
