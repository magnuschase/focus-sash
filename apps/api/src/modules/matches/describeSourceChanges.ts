import type { ISourceState } from '@focus-sash/db';

const RESULT_LETTER: Record<string, string> = { WIN: 'W', LOSS: 'L', TIE: 'T' };
const letters = (games: Array<string | null>) =>
	games.map((result) => (result ? (RESULT_LETTER[result] ?? '?') : '–')).join(' ') || 'none';
const resultOf = (result: string | null) => result?.toLowerCase() ?? 'none';

/**
 * What taking the source's version would change, in words: e.g. "Result: win → loss", "Games:
 * W W → L L". `nameOf` names a species.
 */
export const describeSourceChanges = (
	current: ISourceState,
	source: ISourceState,
	nameOf: (speciesId: string) => string
): string[] => {
	const changes: string[] = [];
	if (current.opponentName !== source.opponentName) {
		changes.push(`Opponent: ${current.opponentName} → ${source.opponentName}`);
	}
	if (current.roundLabel !== source.roundLabel) {
		changes.push(`Title: ${current.roundLabel ?? 'none'} → ${source.roundLabel ?? 'none'}`);
	}
	if (current.bestOf !== source.bestOf) {
		changes.push(`Best of ${current.bestOf} → best of ${source.bestOf}`);
	}
	if (current.result !== source.result) {
		changes.push(`Result: ${resultOf(current.result)} → ${resultOf(source.result)}`);
	}
	if (letters(current.games) !== letters(source.games)) {
		changes.push(`Games: ${letters(current.games)} → ${letters(source.games)}`);
	}
	const six = (state: ISourceState) =>
		state.opponentTeam.map((member) => nameOf(member.speciesId)).join(', ') || 'none';
	if (six(current) !== six(source)) {
		changes.push(`Their team: ${six(current)} → ${six(source)}`);
	} else {
		const changed = source.opponentTeam.filter((member, index) => {
			const before = current.opponentTeam[index];
			return (
				!before ||
				before.item !== member.item ||
				before.ability !== member.ability ||
				before.nature !== member.nature ||
				before.moves.join() !== member.moves.join()
			);
		});
		if (changed.length) {
			changes.push(`Their sets: ${changed.map((member) => nameOf(member.speciesId)).join(', ')}`);
		}
	}
	return changes;
};
