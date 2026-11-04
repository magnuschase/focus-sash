import { and, eq, inArray } from 'drizzle-orm';
import { scoreArchetypes, type IArchetypeRule } from '@focus-sash/contracts';
import {
	archetypeSpecies,
	archetypes,
	matchArchetypes,
	matches,
	opponentTeamMembers,
	species,
} from '../schema';
import type { DatabaseExecutor } from '../matches/DatabaseExecutor.type';
import type { IRetagScope } from './RetagScope.interface';

/** Rows of one insert, well below Postgres' limit on bound parameters. */
const INSERT_CHUNK = 2_000;

/**
 * Tags the matches in `scope` with the archetypes their opponent team fits (business rule 7): the
 * presets and the match owner's own archetypes of the match's format. Automatic tags are replaced;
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
				scope.formatId ? eq(matches.formatId, scope.formatId) : undefined
			)
		);
	if (!targets.length) {
		return;
	}
	const matchIds = targets.map((target) => target.id);
	const [sixRows, ruleRows] = await Promise.all([
		db
			.select({ matchId: opponentTeamMembers.matchId, speciesId: opponentTeamMembers.speciesId })
			.from(opponentTeamMembers)
			.where(inArray(opponentTeamMembers.matchId, matchIds)),
		db
			.select({
				id: archetypes.id,
				userId: archetypes.userId,
				formatId: archetypes.formatId,
				tagThreshold: archetypes.tagThreshold,
				speciesId: archetypeSpecies.speciesId,
				weight: archetypeSpecies.weight,
			})
			.from(archetypes)
			.innerJoin(archetypeSpecies, eq(archetypeSpecies.archetypeId, archetypes.id))
			.where(inArray(archetypes.formatId, [...new Set(targets.map((target) => target.formatId))])),
	]);
	const speciesIds = [...new Set([...sixRows, ...ruleRows].map((row) => row.speciesId))];
	const baseRows = speciesIds.length
		? await db
				.select({ id: species.id, baseSpecies: species.baseSpecies })
				.from(species)
				.where(inArray(species.id, speciesIds))
		: [];
	const bases = new Map(baseRows.map((row) => [row.id, row.baseSpecies]));
	const baseOf = (speciesId: string) => bases.get(speciesId) ?? speciesId;

	const rules = new Map<string, IArchetypeRule & { userId: string | null; formatId: string }>();
	ruleRows.forEach(({ id, userId, formatId, tagThreshold, speciesId, weight }) => {
		// A tag given by hand only never tags a match by itself.
		if (tagThreshold === null) {
			return;
		}
		const rule = rules.get(id) ?? { id, userId, formatId, tagThreshold, species: [] };
		rule.species.push({ speciesId, weight });
		rules.set(id, rule);
	});
	const sixes = new Map<string, string[]>();
	sixRows.forEach(({ matchId, speciesId }) => {
		sixes.set(matchId, [...(sixes.get(matchId) ?? []), speciesId]);
	});
	const tags = targets.flatMap((target) => {
		const candidates = [...rules.values()].filter(
			(rule) =>
				rule.formatId === target.formatId && (rule.userId === null || rule.userId === target.userId)
		);
		return scoreArchetypes(sixes.get(target.id) ?? [], candidates, baseOf).map(
			({ archetypeId, score }) => ({
				matchId: target.id,
				archetypeId,
				assignedBy: 'AUTO' as const,
				score,
			})
		);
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
