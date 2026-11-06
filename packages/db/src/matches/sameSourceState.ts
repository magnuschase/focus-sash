import type { ISourceState } from './SourceState.interface';

/** The state with its keys in one order, so two equal states write the same JSON. */
const normalized = (state: ISourceState) => ({
	opponentName: state.opponentName,
	roundLabel: state.roundLabel,
	bestOf: state.bestOf,
	result: state.result,
	games: state.games,
	opponentTeam: state.opponentTeam.map(({ speciesId, item, ability, nature, moves }) => ({
		speciesId,
		item,
		ability,
		nature,
		moves,
	})),
});

/** Whether two states of a match's source say the same. */
export const sameSourceState = (a: ISourceState, b: ISourceState) =>
	JSON.stringify(normalized(a)) === JSON.stringify(normalized(b));
