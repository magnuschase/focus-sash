import type { PaletteColor, ParsedPaste, SavePlannedOpponent } from '@focus-sash/contracts';

const NAME_MAX_LENGTH = 60;
const NOTES_MAX_LENGTH = 20_000;

/**
 * An opposing team from its pokepast.es paste, as the planner stores it: named by the paste's
 * title, else its author, else its first two Pokémon; with the paste's notes and no plans yet.
 */
export const toPastedOpponent = (
	paste: ParsedPaste,
	pasteUrl: string,
	color: PaletteColor | null
): SavePlannedOpponent => {
	const six = paste.members.slice(0, 6);
	const name =
		paste.title?.trim() ||
		paste.author?.trim() ||
		six
			.slice(0, 2)
			.map(({ species }) => species.name)
			.join(' & ');
	return {
		name: name.slice(0, NAME_MAX_LENGTH).trim(),
		notes: (paste.notes ?? '').slice(0, NOTES_MAX_LENGTH),
		color,
		opponentTeam: six.map(({ species, item, ability, nature, evs, moves }) => ({
			speciesId: species.id,
			item,
			ability,
			nature,
			evs,
			moves,
		})),
		plans: [],
		pasteUrl,
	};
};
