'use client';

import { useDebounceValue } from '@focus-sash/hooks';
import type { IGameFilterValues } from './GameFilterValues.interface';

const TYPING_DELAY_MS = 300;

/** Query params of the filters; typed text waits until the user stops typing. */
export const useGameFilterQuery = (values: IGameFilterValues) => {
	const opponent = useDebounceValue(values.opponent.trim(), TYPING_DELAY_MS);
	const title = useDebounceValue(values.title.trim(), TYPING_DELAY_MS);
	return {
		result: values.result ?? undefined,
		bestOf: values.bestOf ?? undefined,
		source: values.source ? [values.source] : undefined,
		archetypeId: values.archetypeId ? [values.archetypeId] : undefined,
		opponent: opponent || undefined,
		opponentSpecies: values.opponentPokemon.length
			? values.opponentPokemon.map((mon) => mon.speciesId)
			: undefined,
		title: title || undefined,
	};
};
