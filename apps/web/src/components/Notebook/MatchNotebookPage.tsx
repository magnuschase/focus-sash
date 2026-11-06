'use client';

import { useMatch } from '@focus-sash/hooks';
import { Button, Card, CardDescription, CardHeader, CardTitle, Spinner } from '@focus-sash/ui';
import { ArrowLeft } from 'lucide-react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { useState } from 'react';
import { MatchHistory } from './MatchHistory';
import { MatchNotebookForm } from './MatchNotebookForm';
import { SourceProposalBanner } from './SourceProposalBanner';

/** The form for an existing match, once it is loaded; it says when the match changes meanwhile. */
const EditMatch = ({
	teamId,
	matchId,
	onSaved,
}: {
	teamId: string;
	matchId: string;
	onSaved: () => void;
}) => {
	const { data: match, isError } = useMatch(matchId);
	/** The version the form was opened at; a newer one arriving later is only announced. */
	const [editing, setEditing] = useState<number | null>(null);
	if (match && editing === null) {
		setEditing(match.version);
	}

	if (isError) {
		return <p className='text-sm text-muted'>This match could not be loaded.</p>;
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
					className='mb-6 flex flex-wrap items-center justify-between gap-3 rounded-lg border border-accent/40 bg-accent-muted px-4 py-3 text-sm'
				>
					This match was saved somewhere else since you opened it.
					<Button size='sm' variant='secondary' onClick={() => setEditing(match.version)}>
						Load the latest version
					</Button>
				</p>
			)}
			<SourceProposalBanner match={match} onTaken={setEditing} />
			<MatchNotebookForm
				// A new version starts the form over from it.
				key={version}
				teamId={teamId}
				match={match.version === version ? match : { ...match, version }}
				onSaved={onSaved}
			/>
			<MatchHistory matchId={matchId} version={match.version} onRestored={setEditing} />
		</>
	);
};

/**
 * The match notebook on a page of its own: a new match for the team, or the match with `matchId`
 * to edit, imported ones included. Saving goes back to the team's matches.
 */
export const MatchNotebookPage = ({ teamId, matchId }: { teamId: string; matchId?: string }) => {
	const router = useRouter();
	const backTo = `/teams/${teamId}/matches`;
	const onSaved = () => router.push(backTo);

	return (
		<Card>
			<CardHeader className='flex-col items-start gap-2'>
				<Link
					href={backTo}
					className='inline-flex items-center gap-1.5 text-sm text-muted hover:text-foreground'
				>
					<ArrowLeft aria-hidden className='size-4' />
					Matches
				</Link>
				<CardTitle>{matchId ? 'edit match' : 'add a note'}</CardTitle>
				<CardDescription>
					{matchId
						? 'Every change is kept in the match’s history.'
						: 'Who you played, the opponent team and what both sides brought in each game. Unsaved notes stay in this browser.'}
				</CardDescription>
			</CardHeader>
			{matchId ? (
				<EditMatch teamId={teamId} matchId={matchId} onSaved={onSaved} />
			) : (
				<MatchNotebookForm teamId={teamId} match={null} onSaved={onSaved} />
			)}
		</Card>
	);
};
