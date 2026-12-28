const MEGA_NAME = /-Mega(?:-[XYZ])?$/;

/**
 * A Pokémon that comes back as a mega is switched in under the mega's name, and the parser only takes
 * "-Mega" off it. That is not always the name it had before: "Floette-Eternal" comes back as
 * "Floette-Mega", "Tatsugiri" as "Tatsugiri-Curly-Mega". It would count as one more Pokémon and push
 * out the fourth, so those switches get the name it was last switched in with before evolving.
 */
export const nameReturningMegas = (log: string): string => {
	const names = new Map<string, string>();
	return log
		.split('\n')
		.map((line) => {
			const [start, kind, target = '', details = '', ...rest] = line.split('|');
			if (kind !== 'switch' && kind !== 'drag') {
				return line;
			}
			// "p1a: Nick" is the same Pokémon in either position.
			const pokemon = `${target.slice(0, 2)}${target.slice(target.indexOf(':'))}`;
			const [name = '', ...traits] = details.split(',');
			if (!MEGA_NAME.test(name)) {
				names.set(pokemon, name);
				return line;
			}
			const known = names.get(pokemon) ?? name;
			return [start, kind, target, [known, ...traits].join(','), ...rest].join('|');
		})
		.join('\n');
};
