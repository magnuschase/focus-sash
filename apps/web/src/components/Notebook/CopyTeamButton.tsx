'use client';

import { Button, toast } from '@focus-sash/ui';
import { Copy } from 'lucide-react';
import { copyToClipboard } from '@/lib/copyToClipboard';
import { toOpponentPaste } from '@/lib/toOpponentPaste';

/**
 * Copies an opponent team in Showdown's export format, to paste into its teambuilder or a damage
 * calc. The team is read on click, so a form gives what it holds right now.
 */
export const CopyTeamButton = ({
	getTeam,
}: {
	getTeam: () => Parameters<typeof toOpponentPaste>[0];
}) => (
	<Button
		type='button'
		size='sm'
		variant='outline'
		onClick={() => {
			const text = toOpponentPaste(getTeam());
			if (!text) {
				toast.error('Add a Pokémon of their team first');
				return;
			}
			copyToClipboard(text, 'the team').catch(() => undefined);
		}}
	>
		<Copy aria-hidden />
		Copy team
	</Button>
);
