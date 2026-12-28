import { AppWindow } from '../app/AppWindow';
import type { IScript } from '../app/Script.interface';
import { useDemo } from '../app/useDemo';
import { Feature, STAGE } from '../components/Feature';
import { UsagePage } from './pages';

const SCRIPT: IScript = {
	shots: [
		{ at: 0, scroll: 452 },
		{ at: 190, length: 70, scroll: 1065 },
		{ at: 300, length: 100, zoom: 1.7, focusX: 0.99, focusY: 0.08 },
	],
	reveals: [
		{ from: 26, target: 'tbody tr', step: 7 },
		{ from: 200, target: 'main ol > li', step: 3 },
	],
};

export const UsageScene = () => {
	const { teamId } = useDemo();
	return (
		<Feature
			title='See what actually wins.'
			detail='Who you bring, who leads and how it goes, over every game you have.'
		>
			<AppWindow page={UsagePage} route={`/teams/${teamId}/usage`} script={SCRIPT} {...STAGE} />
		</Feature>
	);
};
