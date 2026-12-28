import { AppWindow } from '../app/AppWindow';
import type { IScript } from '../app/Script.interface';
import { Feature, STAGE } from '../components/Feature';
import { CalculatorPage } from './pages';

const SCRIPT: IScript = {
	shots: [
		{ at: 0, scroll: 0 },
		{ at: 356, length: 60, zoom: 1.045, focusX: 0.5, focusY: 0.02 },
	],
	pointer: [
		{ at: 90, target: '[aria-label$=": load a member"] button @1', click: true },
		{ at: 180, target: '[aria-label="Opponent team: load a member"] button @5', click: true },
		{ at: 300, target: '[aria-label="Weather"] button @2', click: true },
	],
};

export const CalculatorScene = () => (
	<Feature
		title='Settle it with numbers.'
		detail='A damage calculator that already knows your sets, and theirs.'
	>
		<AppWindow
			page={CalculatorPage}
			route='/calc'
			script={SCRIPT}
			header={false}
			pageWidth={1240}
			{...STAGE}
		/>
	</Feature>
);
