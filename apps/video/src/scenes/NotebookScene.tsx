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
			text: "turn 1 double mega\nthey didn't protect the zard\nzard probably has a similar spread to mine, +1 dpulse from arch did exactly 50%",
		},
		{
			from: 200,
			to: 280,
			target: '[name="games.1.notes"]',
			text: "t1: both mega, i go heat wave + sleep powder, both zards fall asleep\nt2: heat wave + sludge bomb, didn't land\nt3: they switched in pelipper and weather balled my zard, great play",
		},
		{
			from: 305,
			to: 372,
			target: '[name="games.2.notes"]',
			text: 't1 double mega, sleep powder into the zards, but mine protects\nt2 weather ball + sludge bomb kills their venusaur, their zard is still asleep\nnice ending, chomp never got touched in the back',
		},
	],
};

export const NotebookScene = () => {
	const { teamId, matchId } = useDemo();
	return (
		<Feature
			title='Write down what you couldn’t record.'
			detail='Playing in Champions, not on Showdown? Add the picks, the megas and your notes by hand.'
			until={HISTORY}
			next={{
				title: 'Fix a note later.',
				detail: 'Every change is saved, so you can always go back to an older version.',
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
