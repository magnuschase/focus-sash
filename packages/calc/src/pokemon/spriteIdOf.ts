const toId = (text: string) => text.toLowerCase().replace(/[^a-z0-9]/g, '');

/** Formes whose sprite is that of their species alone. */
const WHOLE_NAMES = ['Kommo-o', 'Porygon-Z'];
const PLAIN_FORMES = [
	'Gourgeist-Average',
	'Lycanroc-Midday',
	'Aegislash-Shield',
	'Tatsugiri-Curly',
];
/** Megas that several formes share: the sprite follows the forme it came from (the first by default). */
const SHARED_MEGAS: Record<string, Record<string, string>> = {
	'Mega Meowstic': { Meowstic: 'meowstic-mmega', 'Meowstic-F': 'meowstic-fmega' },
	'Mega Tatsugiri': {
		'Tatsugiri-Curly': 'tatsugiri-curlymega',
		'Tatsugiri-Droopy': 'tatsugiri-droopymega',
		'Tatsugiri-Stretchy': 'tatsugiri-stretchymega',
	},
};

/**
 * Pokémon Showdown's sprite id of a forme: "Mega Charizard Y" is "charizard-megay". The species tells
 * a shared mega apart.
 */
export const spriteIdOf = (forme: string, species = '') => {
	const shared = SHARED_MEGAS[forme];
	if (shared) {
		return shared[species] ?? Object.values(shared)[0] ?? toId(forme);
	}
	const mega = /^Mega (.+?)(?: ([XYZ]))?$/.exec(forme);
	if (mega) {
		return `${toId(mega[1] ?? '')}-mega${(mega[2] ?? '').toLowerCase()}`;
	}
	const [name = '', ...rest] = forme.split('-');
	return WHOLE_NAMES.includes(forme) || PLAIN_FORMES.includes(forme) || rest.length === 0
		? toId(PLAIN_FORMES.includes(forme) ? name : forme)
		: `${toId(name)}-${toId(rest.join(''))}`;
};
