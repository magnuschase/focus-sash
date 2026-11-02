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
import { ApiStatus } from './ApiStatus';
import { FeaturePanel } from './FeaturePanel';
import { LimitlessPanel } from './LimitlessPanel';
import { ModuleCard } from './ModuleCard';

export const Dashboard = () => (
	<div className='my-auto flex flex-col gap-8 py-8'>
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
					<Button size='sm' variant='primary' disabled title='Stage 2'>
						Sync Logs
					</Button>
				</span>
			</CardHeader>
			<div className='grid gap-4 md:grid-cols-3'>
				<ModuleCard
					href='/matchups'
					icon={LayoutGrid}
					label='Matchups'
					title='Matchup Matrix'
					description='Archetype analysis, lead rates & plans vs top opposing teams.'
					meta={['Archetype tags', 'Reg M-C']}
				/>
				<ModuleCard
					href='/usage'
					icon={BarChart3}
					label='Usage'
					title='Usage Analytics'
					description='Your usage, lead combos and win rates across every source.'
					meta={['Showdown', 'Champions', 'Limitless']}
				/>
				<ModuleCard
					href='/notes'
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
				badge='stage 2'
				title='Showdown Replay Hub'
				description='Import Pokémon Showdown replay URLs or your whole account to parse leads, brings, megas and Bo3 sets.'
				href='/sd'
				cta='Open Showdown Parser'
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
				href='/notes'
				cta='Launch Match Notebook'
			/>
			<LimitlessPanel />
		</div>
	</div>
);
