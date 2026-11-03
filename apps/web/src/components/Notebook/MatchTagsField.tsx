'use client';

import { ARCHETYPE_TAG_SOURCE, type MatchDetail } from '@focus-sash/contracts';
import { useArchetypes, useSetMatchTags } from '@focus-sash/hooks';
import { FormFieldWrapper, MultiCombobox, toast } from '@focus-sash/ui';
import Link from 'next/link';

/**
 * The match's archetype tags, changed right away (they are not part of the notes' versions). The
 * automatic ones come from the archetypes its opponent team fits; one taken off stays off.
 */
export const MatchTagsField = ({ match }: { match: MatchDetail }) => {
	const { data: archetypes } = useArchetypes({ formatId: match.formatId, page: 1, pageSize: 100 });
	const setTags = useSetMatchTags();
	const automatic = match.tags.filter((tag) => tag.assignedBy === ARCHETYPE_TAG_SOURCE.Auto);

	return (
		<FormFieldWrapper
			name='matchTags'
			label='Archetypes'
			labelRight={
				<Link href='/archetypes' className='text-link hover:underline'>
					Manage archetypes
				</Link>
			}
			description={
				automatic.length
					? `Tagged automatically: ${automatic.map((tag) => tag.name).join(', ')}. Your changes stick.`
					: 'Tagged automatically with every archetype the opponent team fits; your changes stick.'
			}
			error={null}
		>
			<MultiCombobox
				id='matchTags'
				options={(archetypes?.items ?? []).map((archetype) => ({
					value: archetype.id,
					label: archetype.name,
				}))}
				value={match.tags.map((tag) => tag.archetypeId)}
				onChange={(archetypeIds) =>
					setTags.mutate(
						{ matchId: match.id, archetypeIds },
						{ onSuccess: () => toast.success('Tags saved') }
					)
				}
				placeholder={archetypes?.items.length ? 'Add a tag' : 'No archetypes for this format yet'}
				disabled={!archetypes?.items.length || setTags.isPending}
				showSelectedAsPills
				searchPlaceholder='Search archetypes…'
				emptyLabel='No archetype by that name'
			/>
		</FormFieldWrapper>
	);
};
