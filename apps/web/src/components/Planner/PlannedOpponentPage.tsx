'use client';

import { POKEDATA_TOURNAMENT_ID } from '@focus-sash/contracts';
import { useMatch, usePlannedOpponent, useTournamentStandings } from '@focus-sash/hooks';
import { Button, Card, CardDescription, CardHeader, CardTitle, Spinner } from '@focus-sash/ui';
import { ArrowLeft } from 'lucide-react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { useState } from 'react';
import { toOpponentTeamValues } from '@/lib/toOpponentTeamValues';
import { toPlannedOpponentValues } from '@/lib/toPlannedOpponentValues';
import { PlannedOpponentForm } from './PlannedOpponentForm';

const banner =
	'mb-6 flex flex-wrap items-center justify-between gap-3 rounded-lg border border-accent/40 bg-accent-muted px-4 py-3 text-sm';

/** The form for an opposing team of the planner, once it is loaded; a newer version is announced. */
const EditPlanned = ({
	teamId,
	plannedOpponentId,
	backTo,
	onSaved,
}: {
	teamId: string;
	plannedOpponentId: string;
	backTo: string;
	onSaved: () => void;
}) => {
	const { data: planned, isError } = usePlannedOpponent(plannedOpponentId);
	/** The version the form was opened at; a newer one arriving later is only announced. */
	const [editing, setEditing] = useState<number | null>(null);
	if (planned && editing === null) {
		setEditing(planned.version);
	}

	if (isError) {
		return <p className='text-sm text-muted'>This opponent team could not be loaded.</p>;
	}
	if (!planned) {
		return <Spinner className='mx-auto size-6' />;
	}
	const version = editing ?? planned.version;
	return (
		<>
			{planned.version !== version && (
				<p role='alert' className={banner}>
					This opponent team was saved somewhere else since you opened it.
					<Button size='sm' variant='secondary' onClick={() => setEditing(planned.version)}>
						Load the latest version
					</Button>
				</p>
			)}
			<PlannedOpponentForm
				// A new version starts the form over from it.
				key={version}
				teamId={teamId}
				planned={planned.version === version ? planned : { ...planned, version }}
				defaultValues={toPlannedOpponentValues(planned)}
				backTo={backTo}
				onSaved={onSaved}
			/>
		</>
	);
};

/** A new opposing team whose six is taken from one of the user's matches, once it is loaded. */
const FromMatch = ({
	teamId,
	matchId,
	backTo,
	onSaved,
}: {
	teamId: string;
	matchId: string;
	backTo: string;
	onSaved: () => void;
}) => {
	const { data: match, isError } = useMatch(matchId);
	if (isError) {
		return <p className='text-sm text-muted'>This match could not be loaded.</p>;
	}
	if (!match) {
		return <Spinner className='mx-auto size-6' />;
	}
	return (
		<PlannedOpponentForm
			teamId={teamId}
			planned={null}
			defaultValues={{
				...toPlannedOpponentValues(null),
				name: match.opponentName.slice(0, 60),
				opponentTeam: toOpponentTeamValues(match.opponentTeam),
			}}
			sourceMatchId={match.id}
			backTo={backTo}
			onSaved={onSaved}
		/>
	);
};

/** A new opposing team taken from a player's team sheet in a tournament. */
const FromTournament = ({
	teamId,
	externalId,
	player,
	backTo,
	onSaved,
}: {
	teamId: string;
	externalId: string;
	player: string;
	backTo: string;
	onSaved: () => void;
}) => {
	const { data, isError } = useTournamentStandings(externalId, { player, page: 1, pageSize: 1 });
	const standing = data?.items[0];
	if (isError || (data && !standing)) {
		return <p className='text-sm text-muted'>This player could not be found in the tournament.</p>;
	}
	if (!data || !standing) {
		return <Spinner className='mx-auto size-6' />;
	}
	const { wins, losses, ties } = standing.record;
	const place = standing.placing ? `#${standing.placing} ` : '';
	return (
		<PlannedOpponentForm
			teamId={teamId}
			planned={null}
			defaultValues={{
				...toPlannedOpponentValues(null),
				name: `${standing.name} · ${place}${data.tournament.name}`.slice(0, 60),
				notes: `${place}at ${data.tournament.name} (${wins}–${losses}${ties ? `–${ties}` : ''}): ${data.tournament.url}`,
				opponentTeam: toOpponentTeamValues(standing.team),
			}}
			{...(POKEDATA_TOURNAMENT_ID.test(externalId)
				? { pokedataTournamentId: externalId }
				: { limitlessTournamentId: externalId })}
			backTo={backTo}
			onSaved={onSaved}
		/>
	);
};

/**
 * An opposing team of a team's matchup planner on a page of its own: a new one (typed in, pasted,
 * from the match `fromMatchId`, or from `fromTournament`'s `player`), or the one with
 * `plannedOpponentId` to edit. Saving goes back to the planner.
 */
export const PlannedOpponentPage = ({
	teamId,
	plannedOpponentId,
	fromMatchId,
	fromTournament,
}: {
	teamId: string;
	plannedOpponentId?: string;
	fromMatchId?: string;
	/** A tournament and one of its players. */
	fromTournament?: { externalId: string; player: string };
}) => {
	const router = useRouter();
	const backTo = `/teams/${teamId}/planner`;
	const onSaved = () => router.push(backTo);
	const form = (() => {
		if (plannedOpponentId) {
			return (
				<EditPlanned
					teamId={teamId}
					plannedOpponentId={plannedOpponentId}
					backTo={backTo}
					onSaved={onSaved}
				/>
			);
		}
		if (fromTournament) {
			return (
				<FromTournament
					teamId={teamId}
					externalId={fromTournament.externalId}
					player={fromTournament.player}
					backTo={backTo}
					onSaved={onSaved}
				/>
			);
		}
		if (fromMatchId) {
			return <FromMatch teamId={teamId} matchId={fromMatchId} backTo={backTo} onSaved={onSaved} />;
		}
		return (
			<PlannedOpponentForm
				teamId={teamId}
				planned={null}
				defaultValues={toPlannedOpponentValues(null)}
				backTo={backTo}
				onSaved={onSaved}
			/>
		);
	})();

	const description = (() => {
		if (fromTournament) {
			return 'Their six is the team sheet they played: name it and add the plans against it.';
		}
		return fromMatchId
			? 'Their six comes from your match: name it and add the plans against it.'
			: 'A team you expect to face: its six, the plans against it and your notes.';
	})();

	return (
		<Card>
			<CardHeader className='flex-col items-start gap-2'>
				<Link
					href={backTo}
					className='inline-flex items-center gap-1.5 text-sm text-muted hover:text-foreground'
				>
					<ArrowLeft aria-hidden className='size-4' />
					Planner
				</Link>
				<CardTitle>{plannedOpponentId ? 'edit opponent team' : 'add an opponent team'}</CardTitle>
				<CardDescription>{description}</CardDescription>
			</CardHeader>
			{form}
		</Card>
	);
};
