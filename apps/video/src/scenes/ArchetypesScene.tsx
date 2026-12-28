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
			title='See how you do into each archetype.'
			detail='Opponents get tagged by their team, so you can see which matchups to practice.'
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
