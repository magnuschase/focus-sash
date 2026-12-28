import { AppWindow } from '../app/AppWindow';
import type { IScript } from '../app/Script.interface';
import { useDemo } from '../app/useDemo';
import { Feature, STAGE } from '../components/Feature';
import { MatchupsPage } from './pages';

const SCRIPT: IScript = {
	shots: [
		{ at: 0, scroll: 915 },
		{ at: 110, length: 230, scroll: 1290 },
	],
	reveals: [{ from: 22, target: 'tbody tr', step: 4 }],
};

export const ArchetypesScene = () => {
	const { teamId } = useDemo();
	return (
		<Feature
			title='Know your matchups by archetype.'
			detail='Opponents are tagged by the team they bring, and your record adds up on its own.'
		>
			<AppWindow
				page={MatchupsPage}
				route={`/teams/${teamId}/matchups`}
				script={SCRIPT}
				{...STAGE}
			/>
		</Feature>
	);
};
