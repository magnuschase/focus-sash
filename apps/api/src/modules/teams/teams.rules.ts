import {
	isSamePaste,
	type IParsedTeamMember,
	type StatName,
	type StatSpread,
} from '@focus-sash/integrations';
import type { SpeciesRecord, TeamRecord } from './TeamsRepository.interface';

export const DEFAULT_TEAM_NAME = 'Untitled team';

/** Members whose species is not in the dex (typo, fan-made Pokémon, dex not synced yet). */
export const findUnknownSpecies = (members: IParsedTeamMember[], known: SpeciesRecord[]) => {
	const knownIds = new Set(known.map((record) => record.id));
	return members.filter((member) => !knownIds.has(member.speciesId));
};

/**
 * Species clause: a team may not contain two Pokémon with the same Pokédex number, so forms
 * count as the same Pokémon (e.g. Ogerpon-Wellspring and Ogerpon-Hearthflame).
 * Returns one message per clash.
 */
export const findSpeciesClauseViolations = (
	known: SpeciesRecord[],
	members: IParsedTeamMember[]
) => {
	const byId = new Map(known.map((record) => [record.id, record]));
	const namesByNum = new Map<number, string[]>();
	members.forEach((member) => {
		const record = byId.get(member.speciesId);
		if (record) {
			namesByNum.set(record.num, [...(namesByNum.get(record.num) ?? []), record.name]);
		}
	});
	return [...namesByNum.entries()]
		.filter(([, names]) => names.length > 1)
		.map(([num, names]) => `${names.join(' and ')} are the same Pokémon (#${num})`);
};

/**
 * Stat Points as a member keeps them, like a paste's spread: only the stats that have some, and
 * null when none has.
 */
export const toStoredSpread = (points: Record<StatName, number>): StatSpread | null => {
	const entries = Object.entries(points).filter(([, value]) => value > 0);
	return entries.length ? Object.fromEntries(entries) : null;
};

/** Whether the team's sets changed since the paste it links to; false without a link. */
export const hasPasteChanged = ({
	pasteUrl,
	pasteText,
	linkedPasteText,
}: Pick<TeamRecord, 'pasteUrl' | 'pasteText' | 'linkedPasteText'>) =>
	pasteUrl !== null &&
	pasteText !== null &&
	linkedPasteText !== null &&
	!isSamePaste(pasteText, linkedPasteText);

/** Explicit name, else the pokepaste title, else a placeholder; always within the 60-char limit. */
export const resolveTeamName = (name: string | undefined, pasteTitle: string | undefined) =>
	(name?.trim() || pasteTitle?.trim() || DEFAULT_TEAM_NAME).slice(0, 60);
