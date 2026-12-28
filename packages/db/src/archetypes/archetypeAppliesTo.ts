import { sql } from 'drizzle-orm';
import { archetypeFormats, archetypes } from '../schema';

/** The condition that an archetype applies to a format: restricted to it, or to none at all. */
export const archetypeAppliesTo = (formatId: string) =>
	sql`(
		not exists (
			select 1 from ${archetypeFormats} where ${archetypeFormats.archetypeId} = ${archetypes.id}
		)
		or exists (
			select 1 from ${archetypeFormats}
			where ${archetypeFormats.archetypeId} = ${archetypes.id}
				and ${archetypeFormats.formatId} = ${formatId}
		)
	)`;
