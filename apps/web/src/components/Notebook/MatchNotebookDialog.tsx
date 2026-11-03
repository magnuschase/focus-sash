'use client';

import { useMatch } from '@focus-sash/hooks';
import {
	Button,
	Dialog,
	DialogContent,
	DialogDescription,
	DialogHeader,
	DialogTitle,
	DialogTrigger,
	Spinner,
} from '@focus-sash/ui';
import { useState, type ReactNode } from 'react';
import { MatchNotebookForm } from './MatchNotebookForm';

/** The form for an existing match, once it is loaded; it says when the match changes meanwhile. */
const EditMatch = ({
	teamId,
	matchId,
	onDone,
}: {
	teamId: string;
	matchId: string;
	onDone: () => void;
}) => {
	const { data: match } = useMatch(matchId);
	/** The version the form was opened at; a newer one arriving later is only announced. */
	const [editing, setEditing] = useState<number | null>(null);
	if (match && editing === null) {
		setEditing(match.version);
	}

	if (!match) {
		return <Spinner className='mx-auto size-6' />;
	}
	const version = editing ?? match.version;
	return (
		<>
			{match.version !== version && (
				<p
					role='alert'
					className='flex flex-wrap items-center justify-between gap-3 rounded-lg border border-accent/40 bg-accent-muted px-4 py-3 text-sm'
				>
					This match was saved somewhere else since you opened it.
					<Button size='sm' variant='secondary' onClick={() => setEditing(match.version)}>
						Load the latest version
					</Button>
				</p>
			)}
			<MatchNotebookForm
				// A new version starts the form over from it.
				key={version}
				teamId={teamId}
				match={match.version === version ? match : { ...match, version }}
				onSaved={onDone}
				onCancel={onDone}
			/>
		</>
	);
};

/**
 * The match notebook in a dialog opened by `children`: a new match for the team, or the match with
 * `matchId` to edit, imported ones included.
 */
export const MatchNotebookDialog = ({
	teamId,
	matchId,
	children,
}: {
	teamId: string;
	matchId?: string;
	children: ReactNode;
}) => {
	const [open, setOpen] = useState(false);
	const close = () => setOpen(false);

	return (
		<Dialog open={open} onOpenChange={setOpen}>
			<DialogTrigger asChild>{children}</DialogTrigger>
			<DialogContent className='max-w-5xl'>
				<DialogHeader>
					<DialogTitle>{matchId ? 'edit match' : 'note a match'}</DialogTitle>
					<DialogDescription>
						{matchId
							? 'Every change is kept in the match’s history.'
							: 'Who you played, their six and what both sides brought in each game.'}
					</DialogDescription>
				</DialogHeader>
				{matchId ? (
					<EditMatch teamId={teamId} matchId={matchId} onDone={close} />
				) : (
					<MatchNotebookForm teamId={teamId} match={null} onSaved={close} onCancel={close} />
				)}
			</DialogContent>
		</Dialog>
	);
};
