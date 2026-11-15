import { MATCH_RESULT, type MatchResult } from '@focus-sash/contracts';
import { StatusPill } from '@focus-sash/ui';

const TONE = {
	[MATCH_RESULT.Win]: 'success',
	[MATCH_RESULT.Loss]: 'danger',
	[MATCH_RESULT.Tie]: 'muted',
} as const;

/**
 * "● WIN" — with a Bo3 set's score, e.g. "● WON 2–1", once its games decide it: a set from an
 * official tournament has its result before the player notes its games.
 */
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
	const shown = score && Math.max(score.wins, score.losses) >= 2 ? score : undefined;
	const word = { WIN: score ? 'won' : 'win', LOSS: score ? 'lost' : 'loss', TIE: 'tie' }[result];
	return (
		<StatusPill tone={TONE[result]}>
			{shown ? `${word} ${shown.wins}–${shown.losses}` : word}
		</StatusPill>
	);
};
