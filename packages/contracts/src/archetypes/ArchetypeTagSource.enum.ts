/**
 * Who tagged a match or a planned opponent team with an archetype: automatic tagging (business
 * rule 7) or the user.
 */
export const ARCHETYPE_TAG_SOURCE = {
	Auto: 'AUTO',
	User: 'USER',
} as const;

export type ArchetypeTagSource = (typeof ARCHETYPE_TAG_SOURCE)[keyof typeof ARCHETYPE_TAG_SOURCE];
