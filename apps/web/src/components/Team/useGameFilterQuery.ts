'use client';

import { useDebounceValue } from '@focus-sash/hooks';
import { toId } from '@focus-sash/integrations';
import type { IGameFilterValues } from './GameFilters';

const TYPING_DELAY_MS = 300;

/** Query params of the filters; typed text waits until the user stops typing. */
export const useGameFilterQuery = (values: IGameFilterValues) => {
	const opponentPokemon = toId(useDebounceValue(values.opponentPokemon, TYPING_DELAY_MS));
	const opponent = useDebounceValue(values.opponent ?? '', TYPING_DELAY_MS);
	const move = useDebounceValue(values.move ?? '', TYPING_DELAY_MS);
	return {
		result: values.result ?? undefined,
		source: values.source ? [values.source] : undefined,
		opponentSpecies: opponentPokemon ? [opponentPokemon] : undefined,
		opponent: opponent.trim() || undefined,
		move: move.trim() || undefined,
		offPaste: values.offPaste || undefined,
		archetypeId: values.archetypeId ? [values.archetypeId] : undefined,
	};
};
