'use client';

import type { PlannedOpponent } from '@focus-sash/contracts';
import {
	Button,
	Dialog,
	DialogContent,
	DialogDescription,
	DialogHeader,
	DialogTitle,
	DialogTrigger,
	cn,
} from '@focus-sash/ui';
import { ExternalLink, Eye, Pencil } from 'lucide-react';
import Link from 'next/link';
import { PALETTE_TINTS } from '@/lib/palette/paletteTints';
import { CopyTeamButton } from '../Notebook/CopyTeamButton';
import { PlannedOpponentSummary } from './PlannedOpponentSummary';
import { PlannedRecord } from './PlannedRecord';

/**
 * An eye button that shows everything noted on an opposing team without leaving the page: its
 * notes, sets, plans and the matches against it, with ways to copy the team, open its pokepaste
 * and edit it.
 */
export const PlannedSummaryDialog = ({ planned }: { planned: PlannedOpponent }) => (
	<Dialog>
		<DialogTrigger asChild>
			<Button
				type='button'
				size='sm'
				variant='ghost'
				aria-label={`Show everything on ${planned.name}`}
				title='Show everything on this team'
			>
				<Eye aria-hidden />
			</Button>
		</DialogTrigger>
		<DialogContent
			className={cn(
				'sm:max-w-5xl',
				planned.color && ['border-l-4', PALETTE_TINTS[planned.color].edge]
			)}
		>
			<DialogHeader className='flex-row flex-wrap items-start justify-between gap-3'>
				<span className='flex min-w-0 flex-col gap-1'>
					<DialogTitle className='truncate text-xl'>{planned.name}</DialogTitle>
					<DialogDescription className='flex flex-wrap items-center gap-x-3 gap-y-1 text-xs'>
						<PlannedRecord games={planned.games} />
					</DialogDescription>
				</span>
				<span className='flex flex-wrap items-center gap-2'>
					<CopyTeamButton getTeam={() => planned.opponentTeam} />
					{planned.pasteUrl && (
						<Button asChild size='sm' variant='outline'>
							<a href={planned.pasteUrl} target='_blank' rel='noreferrer'>
								<ExternalLink aria-hidden />
								Pokepaste
							</a>
						</Button>
					)}
					<Button asChild size='sm' variant='outline'>
						<Link href={`/teams/${planned.teamId}/planner/${planned.id}`}>
							<Pencil aria-hidden />
							Edit
						</Link>
					</Button>
				</span>
			</DialogHeader>
			<PlannedOpponentSummary planned={planned} />
		</DialogContent>
	</Dialog>
);
