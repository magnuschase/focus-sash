import { MATCH_RESULT, type MatchResult } from '@focus-sash/contracts';
import { StatusPill } from '@focus-sash/ui';

const TONE = {
	[MATCH_RESULT.Win]: 'success',
	[MATCH_RESULT.Loss]: 'danger',
	[MATCH_RESULT.Tie]: 'muted',
} as const;

/** "● WIN" — with a score for a match, e.g. "● WON 2–1". */
export const ResultPill = ({
	result,
	score,
}: {
	result: MatchResult | null;
	score?: { wins: number; losses: number };
}) => {
	if (!result) {
		return <StatusPill tone='muted'>no result</StatusPill>;
	}
	const word = { WIN: score ? 'won' : 'win', LOSS: score ? 'lost' : 'loss', TIE: 'tie' }[result];
	return (
		<StatusPill tone={TONE[result]}>
			{score ? `${word} ${score.wins}–${score.losses}` : word}
		</StatusPill>
	);
};
