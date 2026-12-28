import { GlobalWorkerOptions, getDocument } from 'pdfjs-dist';
// eslint-disable-next-line import/extensions
import * as pdfWorker from 'pdfjs-dist/build/pdf.worker.mjs';
import type { Team } from '@focus-sash/contracts';
import { useEffect, useRef, useState, type ReactNode } from 'react';
import { cancelRender, continueRender, delayRender } from 'remotion';
import { AGE_DIVISION } from '@/lib/teamList/AgeDivision.enum';
import { TEAM_LIST_PAGES } from '@/lib/teamList/TeamListPages.enum';
import { fillTeamList } from '@/lib/teamList/fillTeamList';
import { toTeamListPokemon } from '@/lib/teamList/toTeamListPokemon';
import fontUrl from '../../../web/public/team-list/IBMPlexSans-Regular.ttf';
import formUrl from '../../../web/public/team-list/team-list.pdf';
import { useDemo } from '../app/useDemo';

// Reads the PDF in the page itself: with its worker loaded, none is started.
Object.assign(globalThis, { pdfjsWorker: pdfWorker });
GlobalWorkerOptions.workerSrc = 'none';

const PAGE_WIDTH = 1400;

/** Nobody's details. */
const PLAYER = {
	playerName: 'Alex Trainer',
	trainerName: 'Trainer',
	battleTeam: '1',
	switchName: 'Trainer',
	playerId: '0000000',
	supportId: '000000000000',
	birthDate: '2000-01-01',
	division: AGE_DIVISION.Masters,
	pages: TEAM_LIST_PAGES.Both,
};

const load = async (url: string) => (await fetch(url)).arrayBuffer();

/** The team list the app makes for the demo team, drawn page by page. */
const drawPages = async (team: Team, canvases: HTMLCanvasElement[]) => {
	const [form, font] = await Promise.all([load(formUrl), load(fontUrl)]);
	const { pdf } = await fillTeamList({ form, font }, PLAYER, team.members.map(toTeamListPokemon));
	const list = await getDocument({ data: new Uint8Array(pdf) }).promise;
	await Promise.all(
		canvases.map(async (canvas, index) => {
			const page = await list.getPage(index + 1);
			const { width } = page.getViewport({ scale: 1 });
			const viewport = page.getViewport({ scale: PAGE_WIDTH / width });
			Object.assign(canvas, { width: viewport.width, height: viewport.height });
			await page.render({ canvas, viewport }).promise;
		})
	);
};

/** Hands the filled team list's two pages, for staff and for opponents, to `children` to place. */
export const TeamListPages = ({
	children,
}: {
	children: (page: (index: number) => ReactNode) => ReactNode;
}) => {
	const { answers, teamId } = useDemo();
	const [handle] = useState(() => delayRender('Filling in the team list'));
	const canvases = useRef<Array<HTMLCanvasElement | null>>([]);

	useEffect(() => {
		drawPages(
			answers[`/teams/${teamId}`] as Team,
			canvases.current.filter((canvas) => canvas !== null)
		)
			.then(() => continueRender(handle))
			.catch(cancelRender);
	}, [answers, handle, teamId]);

	return children((index) => (
		<canvas
			ref={(canvas) => {
				canvases.current[index] = canvas;
			}}
			className='block w-full rounded-lg bg-white'
		/>
	));
};
