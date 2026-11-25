import type { IMatchSnapshot } from '@focus-sash/db';

type Member = IMatchSnapshot['opponentTeam'][number];
type Game = IMatchSnapshot['games'][number];

const RESULT: Record<string, string> = { WIN: 'won', LOSS: 'lost', TIE: 'tied' };
const SET_FIELDS = ['item', 'ability', 'nature'] as const;

const resultOf = (result: string | null) => (result ? (RESULT[result] ?? result) : 'no result');
const same = (a: unknown, b: unknown) => JSON.stringify(a) === JSON.stringify(b);
const picksOf = (game: Game, side: string) => game.picks.filter((pick) => pick.side === side);

/** What changed in one Pokémon of the opponent team, e.g. "Sneasler: item White Herb, moves". */
const memberChange = (before: Member, after: Member, name: string) => {
	const parts = SET_FIELDS.filter((field) => before[field] !== after[field]).map((field) =>
		after[field] ? `${field} ${after[field]}` : `no ${field}`
	);
	if (!same(before.moves, after.moves)) {
		parts.push('moves');
	}
	if (!same(before.evs ?? null, after.evs ?? null)) {
		parts.push('Stat Points');
	}
	return parts.length ? `${name}: ${parts.join(', ')}` : null;
};

/**
 * What a revision changed from the one before it, in a few words each: "Opponent: Blue → Red",
 * "Game 3 removed", "Game 1: your picks changed". Empty for the first revision.
 */
export const describeRevisionChanges = (
	before: IMatchSnapshot | null,
	after: IMatchSnapshot,
	nameOf: (speciesId: string) => string
): string[] => {
	if (!before) {
		return [];
	}
	const changes: string[] = [];
	const was = before.match;
	const now = after.match;
	if (was.teamId !== now.teamId) {
		changes.push('Moved to another team');
	}
	if (was.opponentName !== now.opponentName) {
		changes.push(`Opponent: ${was.opponentName} → ${now.opponentName}`);
	}
	if (was.roundLabel !== now.roundLabel) {
		changes.push(now.roundLabel ? `Title: ${now.roundLabel}` : 'Title removed');
	}
	if (was.bestOf !== now.bestOf) {
		changes.push(`Now a Bo${now.bestOf}`);
	}
	if (was.playedAt !== now.playedAt) {
		changes.push('Time changed');
	}
	if (was.notes !== now.notes) {
		changes.push(now.notes ? 'Match notes changed' : 'Match notes removed');
	}

	[1, 2, 3, 4, 5, 6].forEach((slot) => {
		const a = before.opponentTeam.find((member) => member.slot === slot);
		const b = after.opponentTeam.find((member) => member.slot === slot);
		if (!a && b) {
			changes.push(`Opponent team: ${nameOf(b.speciesId)} added`);
		} else if (a && !b) {
			changes.push(`Opponent team: ${nameOf(a.speciesId)} removed`);
		} else if (a && b && a.speciesId !== b.speciesId) {
			changes.push(`Opponent team: ${nameOf(a.speciesId)} → ${nameOf(b.speciesId)}`);
		} else if (a && b) {
			const change = memberChange(a, b, nameOf(b.speciesId));
			if (change) {
				changes.push(change);
			}
		}
	});

	const numbers = [...new Set([...before.games, ...after.games].map((game) => game.gameNumber))];
	numbers
		.sort((x, y) => x - y)
		.forEach((number) => {
			const a = before.games.find((game) => game.gameNumber === number);
			const b = after.games.find((game) => game.gameNumber === number);
			if (!a || !b) {
				changes.push(`Game ${number} ${b ? 'added' : 'removed'}`);
				return;
			}
			if (a.result !== b.result) {
				changes.push(`Game ${number}: ${resultOf(a.result)} → ${resultOf(b.result)}`);
			}
			if (a.replayId !== b.replayId) {
				changes.push(`Game ${number}: another replay`);
			}
			if (!a.videoUrl !== !b.videoUrl) {
				changes.push(`Game ${number}: video ${b.videoUrl ? 'added' : 'removed'}`);
			} else if (a.videoUrl !== b.videoUrl) {
				changes.push(`Game ${number}: video changed`);
			}
			if (!same(picksOf(a, 'SELF'), picksOf(b, 'SELF'))) {
				changes.push(`Game ${number}: your picks changed`);
			}
			if (!same(picksOf(a, 'OPPONENT'), picksOf(b, 'OPPONENT'))) {
				changes.push(`Game ${number}: their picks changed`);
			}
			if (a.notes !== b.notes) {
				changes.push(`Game ${number}: notes changed`);
			}
		});
	return changes;
};
