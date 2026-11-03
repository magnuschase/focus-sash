'use client';

import { MAX_PAGE_SIZE } from '@focus-sash/contracts';
import { useItems } from '@focus-sash/hooks';
import { toId } from '@focus-sash/integrations';
import { useCallback } from 'react';

const STONES = { megaStone: true, page: 1, pageSize: MAX_PAGE_SIZE } as const;

/**
 * Whether a Pokémon holding an item can mega evolve: the item is a mega stone and unlocks a mega of
 * that Pokémon (Charizard holding Charizardite Y, Floette-Eternal holding Floettite).
 */
export const useMegaStones = () => {
	const { data } = useItems(STONES);
	return useCallback(
		(speciesName: string, itemName: string | null | undefined) => {
			const stone = itemName ? data?.items.find((item) => item.name === itemName) : undefined;
			const base = stone?.megaEvolvesTo?.split('-Mega')[0];
			return Boolean(base && toId(speciesName).startsWith(toId(base)));
		},
		[data]
	);
};
