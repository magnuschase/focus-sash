'use client';

import { Button, Popover, PopoverContent, PopoverTrigger } from '@focus-sash/ui';
import { ChevronDown, ClipboardList, History, Plus, Trophy, type LucideIcon } from 'lucide-react';
import Link from 'next/link';
import { useRef, useState } from 'react';
import { FromMatchDialog } from './FromMatchDialog';
import { FromPastesDialog } from './FromPastesDialog';
import { FromTournamentDialog } from './FromTournamentDialog';

const SOURCE = { Match: 'match', Tournament: 'tournament', Pastes: 'pastes' } as const;

type Source = (typeof SOURCE)[keyof typeof SOURCE];

const SOURCES: Array<{ source: Source; icon: LucideIcon; label: string }> = [
	{ source: SOURCE.Match, icon: History, label: 'From a match' },
	{ source: SOURCE.Tournament, icon: Trophy, label: 'From a tournament' },
	{ source: SOURCE.Pastes, icon: ClipboardList, label: 'From pokepastes' },
];

/**
 * The ways to add opposing teams to a team's planner: as buttons, or on a phone folded into an
 * Actions menu to save room. The dialogs they open live outside the menu, so closing it on a pick
 * leaves them open.
 */
export const PlannerActions = ({ teamId }: { teamId: string }) => {
	const [source, setSource] = useState<Source | null>(null);
	const [menuOpen, setMenuOpen] = useState(false);
	// A pick opens a dialog, which takes the focus: the menu must not hand it back to its button.
	const picked = useRef(false);
	const newHref = `/teams/${teamId}/planner/new`;
	const dialogOf = (of: Source) => ({
		teamId,
		open: source === of,
		onOpenChange: (open: boolean) => setSource(open ? of : null),
	});
	const pick = (of: Source) => {
		picked.current = true;
		setMenuOpen(false);
		setSource(of);
	};

	return (
		<>
			<span className='hidden flex-wrap items-center gap-2 sm:flex'>
				{SOURCES.map(({ source: of, icon: Icon, label }) => (
					<Button key={of} variant='outline' onClick={() => setSource(of)}>
						<Icon aria-hidden />
						{label}
					</Button>
				))}
				<Button asChild variant='primary'>
					<Link href={newHref}>
						<Plus aria-hidden />
						Add an opponent team
					</Link>
				</Button>
			</span>
			<Popover open={menuOpen} onOpenChange={setMenuOpen}>
				<PopoverTrigger asChild>
					<Button variant='outline' className='sm:hidden'>
						Actions
						<ChevronDown aria-hidden />
					</Button>
				</PopoverTrigger>
				<PopoverContent
					align='end'
					className='flex w-64 flex-col gap-1 p-1.5'
					onCloseAutoFocus={(event) => {
						if (picked.current) {
							event.preventDefault();
							picked.current = false;
						}
					}}
				>
					{SOURCES.map(({ source: of, icon: Icon, label }) => (
						<Button key={of} variant='ghost' className='justify-start' onClick={() => pick(of)}>
							<Icon aria-hidden />
							{label}
						</Button>
					))}
					<Button asChild variant='primary' className='justify-start'>
						<Link href={newHref} onClick={() => setMenuOpen(false)}>
							<Plus aria-hidden />
							Add an opponent team
						</Link>
					</Button>
				</PopoverContent>
			</Popover>
			<FromMatchDialog {...dialogOf(SOURCE.Match)} />
			<FromTournamentDialog {...dialogOf(SOURCE.Tournament)} />
			<FromPastesDialog {...dialogOf(SOURCE.Pastes)} />
		</>
	);
};
