import type { LimitlessPhase } from './limitlessDetails.schema';
import type { LimitlessPairing } from './limitlessPairing.schema';

const isDecided = (pairing: LimitlessPairing) => pairing.winner !== null;

/**
 * Whether a tournament is over, as far as its pairings tell (Limitless has no status): its last
 * phase was played, and its final (for a bracket) or every match of its last round is decided.
 */
export const isLimitlessTournamentFinished = (
	phases: LimitlessPhase[],
	pairings: LimitlessPairing[]
) => {
	const last = [...phases].sort((a, b) => a.phase - b.phase).at(-1);
	const played = pairings.filter((pairing) => pairing.phase === (last?.phase ?? 1));
	if (!last || !played.length) {
		return false;
	}
	if (last.type.includes('BRACKET')) {
		return played.some((pairing) => /^T2-/i.test(pairing.match ?? '') && isDecided(pairing));
	}
	const rounds = phases
		.filter((phase) => phase.phase <= last.phase)
		.reduce((total, phase) => total + phase.rounds, 0);
	const lastRound = Math.max(...played.map((pairing) => pairing.round));
	return lastRound >= rounds && played.filter((p) => p.round === lastRound).every(isDecided);
};
