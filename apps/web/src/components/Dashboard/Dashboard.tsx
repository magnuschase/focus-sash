import { Button, Card, CardHeader, CardTitle, MonoLabel } from '@focus-sash/ui';
import {
	BarChart3,
	Gamepad2,
	History,
	LayoutGrid,
	NotebookPen,
	SquareTerminal,
} from 'lucide-react';
import Link from 'next/link';
import { ImportDialog } from '../Showdown/ImportDialog';
import { ApiStatus } from './ApiStatus';
import { FeaturePanel } from './FeaturePanel';
import { LimitlessPanel } from './LimitlessPanel';
import { ModuleCard } from './ModuleCard';

export const Dashboard = () => (
	<div className='flex flex-col gap-8'>
		<Card className='relative overflow-hidden'>
			<div
				aria-hidden
				className='absolute inset-x-0 top-0 h-px bg-linear-to-r from-transparent via-accent-soft/70 to-transparent'
			/>
			<CardHeader className='justify-between select-none'>
				<span className='flex flex-wrap items-center gap-4'>
					<CardTitle className='flex items-center gap-3'>
						<SquareTerminal aria-hidden className='size-6 text-accent-soft' />
						dashboard
					</CardTitle>
					<ApiStatus />
				</span>
				<span className='flex flex-wrap gap-2'>
					<Button asChild size='sm' variant='ghost'>
						<Link href='/teams'>+ Import Pokepaste</Link>
					</Button>
					<Button size='sm' variant='link' disabled title='Later'>
						Run Damage Calc
					</Button>
					<ImportDialog>
						<Button size='sm' variant='primary'>
							Import replays
						</Button>
					</ImportDialog>
				</span>
			</CardHeader>
			<div className='grid gap-4 md:grid-cols-3'>
				<ModuleCard
					href='/team/planner'
					icon={LayoutGrid}
					label='Planner'
					title='Matchup Planner'
					description='Opposing teams to prepare for: lead and back plans with notes, and the games you played against each.'
					meta={['Plans per team', 'Archetypes']}
				/>
				<ModuleCard
					href='/team/usage'
					icon={BarChart3}
					label='Usage'
					title='Usage Analytics'
					description='Your usage, lead combos and win rates across every source.'
					meta={['Showdown', 'Champions', 'Limitless']}
				/>
				<ModuleCard
					href='/team/matches'
					icon={History}
					label='All matches'
					title='Match Archive'
					description='Complete tournament archive, individual Bo3 game logs & replays.'
					meta={['Bo3 sets', 'Revision history']}
				/>
			</div>
		</Card>

		<div className='grid gap-6 lg:grid-cols-3'>
			<FeaturePanel
				icon={Gamepad2}
				label='showdown'
				badge='live'
				title='Import replays'
				description='Paste any number of Showdown replay links (or a name): each game lands in the team that played it, with leads, brings, megas and Bo3 sets.'
				href='/import'
				cta='Open import'
			>
				<div className='flex flex-col gap-2'>
					<MonoLabel>Quick parse replay</MonoLabel>
					<p className='rounded-lg bg-background px-4 py-3 text-sm text-subtle'>
						&gt; https://replay.pokemonshowdown.com/…
					</p>
				</div>
			</FeaturePanel>
			<FeaturePanel
				icon={NotebookPen}
				label='notes'
				badge='stage 3'
				title='Match Notes & Notebook'
				description='Log the opposing six, what both sides brought and led with, who mega evolved, plus calcs and speed tiers — made for Pokémon Champions.'
				href='/team/matches'
				cta='Open matches'
			/>
			<LimitlessPanel />
		</div>
	</div>
);
