import type { IShowteamSet } from './ShowteamSet.interface';

const SHOWTEAM = /^\|showteam\|(p[12])\|(.*)$/;

/** A packed set: nickname|species|item|ability|moves|nature|evs|gender|ivs|shiny|level|… */
const toSet = (packed: string): IShowteamSet | null => {
	const [nickname = '', species = '', item = '', ability = '', moves = '', nature = ''] =
		packed.split('|');
	// Without a nickname the species stands in the first field and the second is empty.
	const name = species || nickname;
	return name
		? {
				species: name,
				item: item || null,
				ability: ability || null,
				moves: moves ? moves.split(',').filter(Boolean) : [],
				nature: nature || null,
			}
		: null;
};

/**
 * The open team sheets a replay shows (`|showteam|p1|…` lines, in formats with open team sheets),
 * by side. A side without one is left out.
 */
export const parseShowteams = (log: string): Partial<Record<'p1' | 'p2', IShowteamSet[]>> =>
	Object.fromEntries(
		log.split('\n').flatMap((line) => {
			const match = SHOWTEAM.exec(line.trim());
			if (!match?.[1] || match[2] === undefined) {
				return [];
			}
			return [[match[1], match[2].split(']').flatMap((packed) => toSet(packed) ?? [])]];
		})
	);
