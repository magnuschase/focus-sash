'use client';

import { ARCHETYPE_TAG_SOURCE, type MatchDetail } from '@focus-sash/contracts';
import { useSetMatchTags } from '@focus-sash/hooks';
import { toast } from '@focus-sash/ui';
import { ArchetypeTagsField } from '../Archetypes/ArchetypeTagsField';

/**
 * The tags of a new note, kept until it is saved: archetypes of the format and new tags typed in
 * (`names`), given by hand only.
 */
export const NewMatchTagsField = ({
	formatId,
	value,
	onChange,
}: {
	formatId: string | undefined;
	value: { archetypeIds: string[]; names: string[] };
	onChange: (value: { archetypeIds: string[]; names: string[] }) => void;
}) => (
	<ArchetypeTagsField
		id='matchTags'
		formatId={formatId}
		archetypeIds={value.archetypeIds}
		names={value.names}
		onChange={onChange}
		description='Type a new tag or pick an archetype; when you save, every archetype the opponent team fits is added too.'
	/>
);

/**
 * The match's tags, changed right away (they are not part of the notes' versions): archetypes of
 * the format, or a new tag typed in. The automatic ones come from the archetypes its opponent team
 * fits; one taken off stays off.
 */
export const MatchTagsField = ({ match }: { match: MatchDetail }) => {
	const setTags = useSetMatchTags();
	const automatic = match.tags.filter((tag) => tag.assignedBy === ARCHETYPE_TAG_SOURCE.Auto);

	return (
		<ArchetypeTagsField
			id='matchTags'
			formatId={match.formatId}
			archetypeIds={match.tags.map((tag) => tag.archetypeId)}
			onChange={({ archetypeIds, names }) =>
				setTags.mutate(
					{ matchId: match.id, archetypeIds, names },
					{ onSuccess: () => toast.success('Tags saved') }
				)
			}
			description={
				automatic.length
					? `Tagged automatically: ${automatic.map((tag) => tag.name).join(', ')}. Your changes stick.`
					: 'Type a new tag or pick an archetype. Archetypes the opponent team fits are added automatically; your changes stick.'
			}
			disabled={setTags.isPending}
		/>
	);
};
