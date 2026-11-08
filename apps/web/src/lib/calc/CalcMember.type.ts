import type { TeamMember } from '@focus-sash/contracts';

/** A Pokémon the calculator can load: a member of the user's team or of a pasted one. */
export type CalcMember = Pick<TeamMember, 'evs' | 'nature' | 'ability' | 'item' | 'moves'> & {
	species: Pick<TeamMember['species'], 'name' | 'spriteId'>;
};
