import { AppWindow } from '../app/AppWindow';
import type { IScript } from '../app/Script.interface';
import { useDemo } from '../app/useDemo';
import { Feature, STAGE } from '../components/Feature';
import { BAR } from '../lib/time';
import { NotebookPage } from './pages';

const HISTORY = 3 * BAR + 30;

const SCRIPT: IScript = {
	shots: [
		{ at: 0, scroll: 612 },
		{ at: 40, length: 60, scroll: 1125 },
		{ at: 170, length: 60, scroll: 1330 },
		{ at: 280, length: 60, scroll: 1600 },
		{ at: HISTORY - 20, length: 70, scroll: 2090 },
	],
	typing: [
		{
			from: 84,
			to: 170,
			target: '[name="games.0.notes"]',
			text: 'T1: both sides mega evolve, their Charizard does not protect.\n+1 Dragon Pulse from Archaludon did exactly 50%.',
		},
		{
			from: 200,
			to: 280,
			target: '[name="games.1.notes"]',
			text: 'T1: Heat Wave + Sleep Powder, both Charizards fall asleep.\nT3: they swap in Pelipper and rain Weather Ball takes ours out.',
		},
		{
			from: 305,
			to: 372,
			target: '[name="games.2.notes"]',
			text: 'T1: Sleep Powder into their Charizard, ours protects.\nT2: Weather Ball + Sludge Bomb removes Venusaur.\nGarchomp stayed untouched in the back.',
		},
	],
};

export const NotebookScene = () => {
	const { teamId, matchId } = useDemo();
	return (
		<Feature
			title='Write down what replays can’t tell you.'
			detail='Picks, leads, megas and your own notes, for every game of the set.'
			until={HISTORY}
			next={{
				title: 'Change your mind any time.',
				detail: 'Every edit is kept, and an older version is one click away.',
			}}
		>
			<AppWindow
				page={NotebookPage}
				route={`/teams/${teamId}/matches/${matchId}`}
				script={SCRIPT}
				{...STAGE}
			/>
		</Feature>
	);
};
