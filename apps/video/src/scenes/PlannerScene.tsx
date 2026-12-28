import { AppWindow } from '../app/AppWindow';
import type { IScript } from '../app/Script.interface';
import { useDemo } from '../app/useDemo';
import { Feature, STAGE } from '../components/Feature';
import { PlannerPage } from './pages';

const VIEWS = '[aria-label="Show"] button, [id*="plannerView"] button';

const SCRIPT: IScript = {
	shots: [
		{ at: 0, scroll: 655 },
		{ at: 90, length: 100, scroll: 1010 },
		{ at: 215, length: 60, scroll: 655 },
	],
	pointer: [
		{ at: 290, target: `${VIEWS} @1`, click: true },
		{ at: 430, target: `${VIEWS} @2`, click: true },
	],
};

export const PlannerScene = () => {
	const { teamId } = useDemo();
	return (
		<Feature
			title='Plan your matchups.'
			detail='Save the teams you expect, what you lead into them and what you keep in the back.'
		>
			<AppWindow page={PlannerPage} route={`/teams/${teamId}/planner`} script={SCRIPT} {...STAGE} />
		</Feature>
	);
};
