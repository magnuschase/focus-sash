/** Showdown export text of a six, each with one move, as a team or a team sheet. */
export const showdownExport = (six: string[]) =>
	six.map((name) => `${name}\nAbility: Pressure\n- Protect\n`).join('\n');
