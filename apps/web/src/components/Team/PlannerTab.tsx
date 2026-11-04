import { Card, CardDescription, CardHeader, CardTitle, StatusPill } from '@focus-sash/ui';
import { ArchetypeMatrix } from './ArchetypeMatrix';

const COMING = [
	'Opposing teams to prepare for: pasted, picked from your opponents or from a recent tournament.',
	'Plans for each: which two lead and which two stay in the back, with notes on the game plan.',
	'The games you played against each team: the same six, or one close to it.',
];

/** The archetype matrix, and what the matchup planner will hold once it arrives. */
export const PlannerTab = ({ teamId }: { teamId: string }) => (
	<div className='flex flex-col gap-6'>
		<ArchetypeMatrix teamId={teamId} />
		<Card>
			<CardHeader className='justify-between'>
				<span className='flex flex-col gap-1'>
					<CardTitle>matchup planner</CardTitle>
					<CardDescription>
						Prepare for the teams you expect to face. The matchups tab shows how past games went;
						the planner is where you decide how to play the next ones.
					</CardDescription>
				</span>
				<StatusPill tone='muted'>coming soon</StatusPill>
			</CardHeader>
			<ul className='flex list-disc flex-col gap-1.5 pl-5 text-sm text-muted'>
				{COMING.map((item) => (
					<li key={item}>{item}</li>
				))}
			</ul>
		</Card>
	</div>
);
