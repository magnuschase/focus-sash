import type { ParsedPaste } from '@focus-sash/contracts';
import type { OpponentTeamFormValues } from '@/lib/schemas/matches/opponentTeamForm.schema';
import { toOpponentTeamValues } from '@/lib/toOpponentTeamValues';

/** A form's opponent team from a parsed paste: its Pokémon with their sets, in order. */
export const opponentTeamFromPaste = ({ members }: ParsedPaste): OpponentTeamFormValues =>
	toOpponentTeamValues(
		members.map((member) => ({
			mon: {
				speciesId: member.species.id,
				name: member.species.name,
				spriteId: member.species.spriteId,
			},
			item: member.item ?? null,
			ability: member.ability ?? null,
			nature: member.nature ?? null,
			evs: member.evs,
			moves: member.moves,
		}))
	);
