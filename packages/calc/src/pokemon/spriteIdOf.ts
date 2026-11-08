const toId = (text: string) => text.toLowerCase().replace(/[^a-z0-9]/g, '');

/** Formes whose sprite is that of their species alone. */
const WHOLE_NAMES = ['Kommo-o'];
const PLAIN_FORMES = ['Gourgeist-Average', 'Lycanroc-Midday', 'Aegislash-Shield'];

/** Pokémon Showdown's sprite id of a forme: "Mega Charizard Y" is "charizard-megay". */
export const spriteIdOf = (forme: string) => {
	if (forme === 'Mega Meowstic') {
		return 'meowstic-mmega';
	}
	const mega = /^Mega (.+?)(?: ([XYZ]))?$/.exec(forme);
	if (mega) {
		return `${toId(mega[1] ?? '')}-mega${(mega[2] ?? '').toLowerCase()}`;
	}
	const [species = '', ...rest] = forme.split('-');
	return WHOLE_NAMES.includes(forme) || PLAIN_FORMES.includes(forme) || rest.length === 0
		? toId(PLAIN_FORMES.includes(forme) ? species : forme)
		: `${toId(species)}-${toId(rest.join(''))}`;
};
