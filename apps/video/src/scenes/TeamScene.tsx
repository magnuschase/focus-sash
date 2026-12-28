import { AppWindow } from '../app/AppWindow';
import type { IScript } from '../app/Script.interface';
import { useDemo } from '../app/useDemo';
import { Feature, STAGE } from '../components/Feature';
import { MembersPage } from './pages';

const SCRIPT: IScript = {
	shots: [
		{ at: 0, scroll: 0 },
		{ at: 100, length: 70, scroll: 440 },
		{ at: 230, length: 110, zoom: 1.07, focusX: 0.5, focusY: 0 },
	],
	reveals: [{ from: 84, target: '[aria-label="Team members"] > *', step: 9 }],
};

export const TeamScene = () => {
	const { teamId } = useDemo();
	return (
		<Feature
			title='Start with your team.'
			detail='Import it from a pokepast.es link or Showdown text, spreads and all.'
		>
			<AppWindow
				page={MembersPage}
				route={`/teams/${teamId}/members`}
				script={SCRIPT}
				pageWidth={1300}
				{...STAGE}
			/>
		</Feature>
	);
};
