import { appliesToFormat } from './appliesToFormat';

/**
 * The formats an archetype can be restricted to (none: every format) so that no format has two of its
 * name, when it has to apply to `formatId`: those `wanted`, unless others of its name (`taken`, the
 * formats of each, none of which applies to `formatId`) have some of them already. One wanted for
 * every format then applies to `formatId` only, as the others may be restricted on purpose.
 */
export const findFreeFormats = (formatId: string, wanted: string[], taken: string[][]) => {
	if (!taken.length) {
		return wanted;
	}
	return wanted.length
		? wanted.filter((wantedId) => !taken.some((formatIds) => appliesToFormat(formatIds, wantedId)))
		: [formatId];
};
