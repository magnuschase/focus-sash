'use client';

import { ARCHETYPE_TAG_SOURCE, type PlannedOpponent } from '@focus-sash/contracts';
import { useSetPlannedArchetypes } from '@focus-sash/hooks';
import { toast } from '@focus-sash/ui';
import { ArchetypeTagsField } from '../Archetypes/ArchetypeTagsField';

/**
 * A planned opponent's tags, changed right away (they are not part of its versions): archetypes
 * of the format, or a new tag typed in. The automatic ones are the archetypes its six fits; one
 * taken off stays off.
 */
export const PlannedArchetypesField = ({
	planned,
	formatId,
}: {
	planned: PlannedOpponent;
	formatId: string | undefined;
}) => {
	const setArchetypes = useSetPlannedArchetypes();
	const automatic = planned.archetypes.filter(
		(archetype) => archetype.assignedBy === ARCHETYPE_TAG_SOURCE.Auto
	);

	return (
		<ArchetypeTagsField
			id='plannedTags'
			formatId={formatId}
			archetypeIds={planned.archetypes.map((archetype) => archetype.id)}
			onChange={({ archetypeIds, names }) =>
				setArchetypes.mutate(
					{ plannedOpponentId: planned.id, archetypeIds, names },
					{ onSuccess: () => toast.success('Tags saved') }
				)
			}
			description={
				automatic.length
					? `Tagged automatically: ${automatic.map((archetype) => archetype.name).join(', ')}. Your changes stick and are saved right away.`
					: 'Type a new tag or pick an archetype. Archetypes the six fits are added automatically; your changes stick and are saved right away.'
			}
			disabled={setArchetypes.isPending}
		/>
	);
};
