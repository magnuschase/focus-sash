import type { LimitlessPhase } from './limitlessDetails.schema';
import type { LimitlessPairing } from './limitlessPairing.schema';
import type { ILimitlessRound } from './LimitlessRound.interface';
import type { LimitlessResult } from './LimitlessResult.type';

const TOP_CUT: Record<string, string> = { T2: 'Finals', T4: 'Top 4', T8: 'Top 8' };

const resultFor = (player: string, winner: string | number | null): LimitlessResult | null => {
	if (winner === null) {
		return null;
	}
	if (winner === 0) {
		return 'TIE';
	}
	// Anyone else, or -1 for a double loss.
	return typeof winner === 'string' && winner.toLowerCase() === player ? 'WIN' : 'LOSS';
};

const labelOf = (pairing: LimitlessPairing, phase: LimitlessPhase | undefined) => {
	const stage = pairing.match ? /^T(\d+)/i.exec(pairing.match)?.[0]?.toUpperCase() : undefined;
	if (stage) {
		return TOP_CUT[stage] ?? `Top ${stage.slice(1)}`;
	}
	return phase?.type === 'SWISS' || !phase ? `Swiss R${pairing.round}` : `Round ${pairing.round}`;
};

/** Bracket matches of one round in order: top 8, then top 4, then the final. */
const stageSize = (pairing: LimitlessPairing) =>
	Number(/^T(\d+)/i.exec(pairing.match ?? '')?.[1] ?? 0);

/**
 * The finished rounds `player` played in a tournament, in the order they were played: their
 * opponent, result and each game's result. Byes, automatic losses without an opponent and rounds
 * still being played are left out.
 */
export const toLimitlessRounds = (
	pairings: LimitlessPairing[],
	player: string,
	phases: LimitlessPhase[]
): ILimitlessRound[] => {
	const me = player.toLowerCase();
	return pairings
		.filter(
			(pairing) =>
				pairing.player2 !== null &&
				[pairing.player1, pairing.player2].some((name) => name.toLowerCase() === me)
		)
		.sort((a, b) => a.round - b.round || stageSize(b) - stageSize(a))
		.flatMap((pairing): ILimitlessRound[] => {
			const result = resultFor(me, pairing.winner);
			if (!result) {
				return [];
			}
			const phase = phases.find((candidate) => candidate.phase === pairing.phase);
			const games = Object.entries(pairing.games)
				.sort(([a], [b]) => Number(a) - Number(b))
				.flatMap(([, game]) => resultFor(me, game.winner) ?? []);
			const opponent =
				pairing.player1.toLowerCase() === me ? (pairing.player2 ?? '') : pairing.player1;
			const count = (wanted: LimitlessResult) => games.filter((game) => game === wanted).length;
			// Bo3 scores that decide the round as it ended; otherwise (none, a concession after game 1,
			// a tie) the round is one game with its result, so every screen shows that result.
			const decided =
				phase?.mode !== 'BO1' &&
				((result === 'WIN' && count('WIN') >= 2) || (result === 'LOSS' && count('LOSS') >= 2));
			const bo1 = phase?.mode === 'BO1' && games.length === 1;
			return [
				{
					key: pairing.match ? `${pairing.round}:${pairing.match}` : String(pairing.round),
					round: pairing.round,
					phase: pairing.phase,
					label: labelOf(pairing, phase),
					bestOf: decided ? 3 : 1,
					opponent,
					result,
					games: decided || bo1 ? games : [result],
				},
			];
		});
};
