import type { ITeamCandidate } from './TeamCandidate.interface';
import { toId } from './toId';

/**
 * Base species id of a species id, e.g. "urshifurapidstrike" → "urshifu"; ids it does not know stay
 * as they are.
 */
export type BaseSpeciesLookup = (speciesId: string) => string;

/** "Urshifu-*" is how team preview hides a forme that is only revealed in battle. */
const HIDDEN_FORME = /-\*$/;

/** Species id of a team preview name: "Urshifu-*" → "urshifu", "Indeedee-F" → "indeedeef". */
export const teamPreviewSpeciesId = (name: string) => toId(name.replace(HIDDEN_FORME, ''));

const sixKey = (speciesIds: string[], baseOf: BaseSpeciesLookup) =>
	[...new Set(speciesIds.map(baseOf))].sort().join(',');

const preferred = (a: ITeamCandidate, b: ITeamCandidate) =>
	Number(a.archived) - Number(b.archived) ||
	Number(b.isActive) - Number(a.isActive) ||
	b.updatedAt.getTime() - a.updatedAt.getTime();

/**
 * The team the user brought to a game: the one in the game's format (any, when `formatId` is null)
 * whose six matches the user's team preview, compared by base species (team preview hides formes, a
 * paste names them, and megas show as their base). With several matches it prefers a team that is
 * not archived, then the active one, then the most recently updated. Null when no team matches.
 */
export const findTeamForSix = (
	teamPreview: string[],
	formatId: string | null,
	teams: ITeamCandidate[],
	baseOf: BaseSpeciesLookup
): string | null => {
	if (!teamPreview.length) {
		return null;
	}
	const key = sixKey(teamPreview.map(teamPreviewSpeciesId), baseOf);
	const [team] = teams
		.filter((candidate) => formatId === null || candidate.formatId === formatId)
		.filter((candidate) => sixKey(candidate.speciesIds, baseOf) === key)
		.sort(preferred);
	return team?.id ?? null;
};
