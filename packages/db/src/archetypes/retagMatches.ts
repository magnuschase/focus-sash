import { and, eq, inArray, isNotNull, isNull, or } from 'drizzle-orm';
import {
	appliesToFormat,
	findShownMegas,
	scoreArchetypes,
	type IArchetypeRule,
} from '@focus-sash/contracts';
import { findMegaDex } from '../dex/findMegaDex';
import {
	archetypes,
	gamePicks,
	games,
	matchArchetypes,
	matches,
	opponentTeamMembers,
	species,
} from '../schema';
import type { DatabaseExecutor } from '../matches/DatabaseExecutor.type';
import { findArchetypeFormats } from './findArchetypeFormats';
import { findArchetypeGroups } from './findArchetypeGroups';
import type { IRetagScope } from './RetagScope.interface';

/** Rows of one insert, well below Postgres' limit on bound parameters. */
const INSERT_CHUNK = 2_000;

/**
 * Tags the matches in `scope` with the archetypes their opponent team fits (business rule 7): the
 * presets and the match owner's own archetypes that apply to the match's format. Automatic tags are replaced;
 * the user's tags (including those taken off) stay. Call it in the transaction that changed the
 * matches or the archetypes.
 */
export const retagMatches = async (db: DatabaseExecutor, scope: IRetagScope) => {
	if (scope.matchIds?.length === 0) {
		return;
	}
	const targets = await db
		.select({ id: matches.id, userId: matches.userId, formatId: matches.formatId })
		.from(matches)
		.where(
			and(
				scope.matchIds ? inArray(matches.id, scope.matchIds) : undefined,
				scope.userId ? eq(matches.userId, scope.userId) : undefined,
				scope.formatIds ? inArray(matches.formatId, scope.formatIds) : undefined
			)
		);
	if (!targets.length) {
		return;
	}
	const matchIds = targets.map((target) => target.id);
	const sixRows = await db
		.select({
			matchId: opponentTeamMembers.matchId,
			speciesId: opponentTeamMembers.speciesId,
			item: opponentTeamMembers.item,
		})
		.from(opponentTeamMembers)
		.where(inArray(opponentTeamMembers.matchId, matchIds));
	// The opponent's Pokémon that mega evolved in the matches' games.
	const megaRows = await db
		.select({ matchId: games.matchId, speciesId: gamePicks.speciesId })
		.from(gamePicks)
		.innerJoin(games, eq(games.id, gamePicks.gameId))
		.where(
			and(
				inArray(games.matchId, matchIds),
				eq(gamePicks.side, 'OPPONENT'),
				eq(gamePicks.megaEvolved, true)
			)
		);
	// A tag given by hand only never tags a match by itself.
	const archetypeRows = await db
		.select({
			id: archetypes.id,
			userId: archetypes.userId,
			tagThreshold: archetypes.tagThreshold,
		})
		.from(archetypes)
		.where(
			and(
				or(
					isNull(archetypes.userId),
					inArray(archetypes.userId, [...new Set(targets.map((target) => target.userId))])
				),
				isNotNull(archetypes.tagThreshold)
			)
		);
	const archetypeIds = archetypeRows.map((row) => row.id);
	const groups = await findArchetypeGroups(db, archetypeIds);
	const formats = await findArchetypeFormats(db, archetypeIds);
	const speciesIds = [
		...new Set([
			...sixRows.map((row) => row.speciesId),
			...megaRows.map((row) => row.speciesId),
			...[...groups.values()].flat().flatMap((group) => group.speciesIds),
		]),
	];
	const baseRows = speciesIds.length
		? await db
				.select({ id: species.id, baseSpecies: species.baseSpecies, sameAs: species.sameAs })
				.from(species)
				.where(inArray(species.id, speciesIds))
		: [];
	const bases = new Map(baseRows.map((row) => [row.id, row.baseSpecies]));
	const kinds = new Map(baseRows.map((row) => [row.id, row.sameAs ?? row.id]));
	const dex = await findMegaDex(db, {
		baseOf: (speciesId) => bases.get(speciesId) ?? speciesId,
		sameAs: (speciesId) => kinds.get(speciesId) ?? speciesId,
	});

	const rules = archetypeRows.flatMap(
		({
			id,
			userId,
			tagThreshold,
		}): Array<IArchetypeRule & { userId: string | null; formatIds: string[] }> =>
			tagThreshold === null
				? []
				: [
						{
							id,
							userId,
							formatIds: formats.get(id) ?? [],
							tagThreshold,
							groups: groups.get(id) ?? [],
						},
					]
	);
	const megaEvolved = new Map<string, string[]>();
	megaRows.forEach(({ matchId, speciesId }) => {
		megaEvolved.set(matchId, [...(megaEvolved.get(matchId) ?? []), speciesId]);
	});
	const sixes = new Map<string, Array<{ speciesId: string; item: string | null }>>();
	sixRows.forEach(({ matchId, speciesId, item }) => {
		sixes.set(matchId, [...(sixes.get(matchId) ?? []), { speciesId, item }]);
	});
	const tags = targets.flatMap((target) => {
		const candidates = rules.filter(
			(rule) =>
				appliesToFormat(rule.formatIds, target.formatId) &&
				(rule.userId === null || rule.userId === target.userId)
		);
		const members = sixes.get(target.id) ?? [];
		const team = {
			six: members.map((member) => member.speciesId),
			megas: findShownMegas({ members, megaEvolved: megaEvolved.get(target.id) ?? [] }, dex),
		};
		return scoreArchetypes(team, candidates, dex).map(({ archetypeId, score }) => ({
			matchId: target.id,
			archetypeId,
			assignedBy: 'AUTO' as const,
			score,
		}));
	});

	await db
		.delete(matchArchetypes)
		.where(and(inArray(matchArchetypes.matchId, matchIds), eq(matchArchetypes.assignedBy, 'AUTO')));
	for (let start = 0; start < tags.length; start += INSERT_CHUNK) {
		// eslint-disable-next-line no-await-in-loop -- chunks run in order inside the caller's transaction
		await db
			.insert(matchArchetypes)
			.values(tags.slice(start, start + INSERT_CHUNK))
			// The user's tags win, including those they took off.
			.onConflictDoNothing();
	}
};
