import { AppWindow } from '../app/AppWindow';
import type { IScript } from '../app/Script.interface';
import { Feature, STAGE } from '../components/Feature';
import { TournamentsPage } from './pages';

const SCRIPT: IScript = {
	shots: [
		{ at: 0, scroll: 0 },
		{ at: 70, length: 80, zoom: 1.04, focusX: 0.5, focusY: 0.2 },
	],
	reveals: [{ from: 24, target: 'tbody tr', step: 10 }],
	pointer: [{ at: 170, target: '[aria-label="Follow Regional Championship"]', click: true }],
};

export const TournamentsScene = () => (
	<Feature
		title='Follow your event live.'
		detail='Turn on live sync, and new rounds land in your notebook while you play, so you can just focus on your notes.'
	>
		<AppWindow
			page={TournamentsPage}
			route='/tours'
			script={SCRIPT}
			header={false}
			pageWidth={1000}
			{...STAGE}
		/>
	</Feature>
);
