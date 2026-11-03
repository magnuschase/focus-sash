import type { PasrsReport } from '@focus-sash/contracts';
import { Card, CardDescription, CardHeader, CardTitle } from '@focus-sash/ui';
import { MonLabel } from '../Team/MonLabel';

/** How often each team member used its four paste moves. */
export const PasrsMovesCard = ({ moves }: { moves: PasrsReport['moves'] }) => (
	<Card>
		<CardHeader className='flex-col items-start gap-1'>
			<CardTitle>move usage</CardTitle>
			<CardDescription>Uses of each Pokémon&apos;s four moves from the paste.</CardDescription>
		</CardHeader>
		<div className='grid gap-4 sm:grid-cols-2 lg:grid-cols-3'>
			{moves.map((row) => (
				<div key={row.mon.name} className='flex flex-col gap-2 rounded-lg bg-surface-raised p-4'>
					<MonLabel mon={row.mon} />
					<ul className='flex flex-col gap-1 text-sm'>
						{row.moves.map((move) => (
							<li key={move.move} className='flex justify-between gap-3'>
								<span>{move.move}</span>
								<span className='font-mono text-muted'>{move.count}</span>
							</li>
						))}
					</ul>
				</div>
			))}
		</div>
	</Card>
);
