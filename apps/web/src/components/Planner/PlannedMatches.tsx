import { MATCH_CONFIDENCE, type PlannedOpponent } from '@focus-sash/contracts';
import { Button, MonoLabel, StatusPill } from '@focus-sash/ui';
import { CirclePlay } from 'lucide-react';
import Link from 'next/link';
import { useState } from 'react';
import { formatPlayedAt } from '@/lib/formatPlayedAt';
import { ResultPill } from '../Team/ResultPill';

const SHOWN = 5;

/** The team's matches against an opposing team: the same six, or four of it, latest first. */
export const PlannedMatches = ({
	teamId,
	matches,
}: {
	teamId: string;
	matches: PlannedOpponent['matches'];
}) => {
	const [all, setAll] = useState(false);
	const shown = all ? matches : matches.slice(0, SHOWN);

	return (
		<section className='flex flex-col gap-2'>
			<MonoLabel>Matches against it</MonoLabel>
			{matches.length ? (
				<ul className='flex flex-col gap-1.5'>
					{shown.map((match) => (
						<li
							key={match.id}
							className='flex flex-wrap items-center gap-x-3 gap-y-1 rounded-lg border border-border/70 px-3 py-2 text-sm'
						>
							<ResultPill
								result={match.result}
								score={match.bestOf === 3 ? match.score : undefined}
							/>
							<span className='min-w-0 flex-1 truncate' title={match.opponentName}>
								{`vs ${match.opponentName}`}
							</span>
							<span className='text-xs text-muted'>{formatPlayedAt(match.playedAt)}</span>
							<StatusPill
								tone={match.confidence === MATCH_CONFIDENCE.Confirmed ? 'success' : 'muted'}
								title={
									match.confidence === MATCH_CONFIDENCE.Confirmed
										? 'Their six was this six'
										: `Their six had ${match.shared} of these Pokémon`
								}
							>
								{match.confidence === MATCH_CONFIDENCE.Confirmed
									? 'same six'
									: `${match.shared} of 6`}
							</StatusPill>
							{match.replays.map(({ gameNumber, url }) => {
								const label = match.bestOf === 3 ? `Replay of game ${gameNumber}` : 'Replay';
								return (
									<a
										key={gameNumber}
										href={url}
										target='_blank'
										rel='noreferrer'
										aria-label={label}
										title={label}
										className='inline-flex items-center gap-0.5 font-mono text-xs text-link hover:underline'
									>
										<CirclePlay aria-hidden className='size-4' />
										{match.bestOf === 3 && gameNumber}
									</a>
								);
							})}
							<Link
								href={`/teams/${teamId}/matches/${match.id}`}
								className='text-xs text-link hover:underline'
							>
								Open notes
							</Link>
						</li>
					))}
				</ul>
			) : (
				<p className='text-sm text-muted'>
					No matches against this six, or four of it, in this team yet.
				</p>
			)}
			{matches.length > SHOWN && (
				<Button
					type='button'
					size='sm'
					variant='ghost'
					className='self-start'
					onClick={() => setAll(!all)}
				>
					{all ? 'Show fewer' : `Show all ${matches.length}`}
				</Button>
			)}
		</section>
	);
};
