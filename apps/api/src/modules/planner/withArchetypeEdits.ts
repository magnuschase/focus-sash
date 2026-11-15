import {
	ARCHETYPE_TAG_SOURCE,
	type PaletteColor,
	type PlannedOpponent,
} from '@focus-sash/contracts';

interface IArchetypeTag {
	id: string;
	name: string;
	color: PaletteColor | null;
}

/**
 * A planned opponent's tags: the archetypes its six fits, in the order they fit it, without those
 * the user took off; then those the user gave it that it does not fit, by name. One the user kept
 * is theirs.
 */
export const withArchetypeEdits = (
	fits: IArchetypeTag[],
	edits: Array<IArchetypeTag & { hidden: boolean }>
): PlannedOpponent['archetypes'] => {
	const hidden = new Set(edits.filter((edit) => edit.hidden).map((edit) => edit.id));
	const given = edits.filter((edit) => !edit.hidden);
	const givenIds = new Set(given.map((edit) => edit.id));
	const fitIds = new Set(fits.map((tag) => tag.id));
	return [
		...fits
			.filter((tag) => !hidden.has(tag.id))
			.map((tag) => ({
				...tag,
				assignedBy: givenIds.has(tag.id) ? ARCHETYPE_TAG_SOURCE.User : ARCHETYPE_TAG_SOURCE.Auto,
			})),
		...given
			.filter((edit) => !fitIds.has(edit.id))
			.sort((a, b) => a.name.localeCompare(b.name))
			.map(({ id, name, color }) => ({ id, name, color, assignedBy: ARCHETYPE_TAG_SOURCE.User })),
	];
};
