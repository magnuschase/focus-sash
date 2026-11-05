import type { IArchetypeGroupRule } from './ArchetypeGroupRule.interface';

/** What automatic tagging needs of an archetype. */
export interface IArchetypeRule {
	id: string;
	/** The weights an opponent team has to add up to. */
	tagThreshold: number;
	groups: IArchetypeGroupRule[];
}
