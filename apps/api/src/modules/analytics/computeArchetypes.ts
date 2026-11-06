import type { TeamArchetypes } from '@focus-sash/contracts';
import type { IArchetypeTag } from './ArchetypeTag.interface';
import { computeUsage } from './computeUsage';
import type { MonLookup } from './MonLookup.type';
import type { ITeamGame } from './TeamGame.interface';
import type { ITeamMemberRecord } from './TeamMemberRecord.interface';
import { toWinRecord } from './toWinRecord';

const MOST_BROUGHT_SHOWN = 4;

/**
 * How the team does against each archetype its opponents were tagged with: the record over the
 * games and the matches against tagged teams, the lead pair it used most and the best one, and the
 * Pokémon it brought most. Games without a result are left out.
 */
export const computeArchetypes = (
	games: ITeamGame[],
	tags: IArchetypeTag[],
	members: ITeamMemberRecord[],
	mon: MonLookup,
	baseOf: (speciesId: string) => string
): TeamArchetypes => {
	const played = games.filter((game) => game.result !== null);
	const tagsOf = new Map<string, IArchetypeTag[]>();
	tags.forEach((tag) => tagsOf.set(tag.matchId, [...(tagsOf.get(tag.matchId) ?? []), tag]));
	const against = new Map<string, { tag: IArchetypeTag; games: ITeamGame[] }>();
	played.forEach((game) => {
		(tagsOf.get(game.matchId) ?? []).forEach((tag) => {
			const entry = against.get(tag.archetypeId) ?? { tag, games: [] };
			entry.games.push(game);
			against.set(tag.archetypeId, entry);
		});
	});
	const matchIds = new Set(played.map((game) => game.matchId));

	return {
		games: played.length,
		untaggedMatches: [...matchIds].filter((matchId) => !tagsOf.has(matchId)).length,
		archetypes: [...against.values()]
			.map(({ tag, games: tagged }) => {
				const usage = computeUsage(tagged, members, mon, baseOf);
				const matchResults = new Map(tagged.map((game) => [game.matchId, game.matchResult]));
				return {
					archetype: {
						id: tag.archetypeId,
						name: tag.name,
						color: tag.color,
						preset: tag.userId === null,
						byHand: tag.tagThreshold === null,
					},
					games: toWinRecord(tagged.map((game) => game.result)),
					matches: toWinRecord([...matchResults.values()]),
					mostCommonLeadPair: usage.leadPairs.mostCommon[0] ?? null,
					bestLeadPair: usage.leadPairs.best[0] ?? null,
					mostBrought: usage.members
						.filter((member) => member.brought.games > 0)
						.sort((a, b) => b.brought.games - a.brought.games)
						.slice(0, MOST_BROUGHT_SHOWN)
						.map((member) => ({ mon: member.mon, ...member.brought })),
				};
			})
			.sort(
				(a, b) =>
					b.matches.games - a.matches.games ||
					b.games.games - a.games.games ||
					a.archetype.name.localeCompare(b.archetype.name)
			),
	};
};
