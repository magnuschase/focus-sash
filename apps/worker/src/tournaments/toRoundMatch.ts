import {
	limitlessSpeciesId,
	type ILimitlessRound,
	type LimitlessStanding,
} from '@focus-sash/integrations';
import type { IRoundMatch } from './RoundMatch.interface';
import type { ITournamentEntryRecord } from './TournamentEntryRecord.interface';

const MAX_LABEL = 100;
const MAX_MOVES = 4;
/** Rounds have no times on their sources: each is a minute after the last, to keep them in order. */
const ROUND_STEP_MS = 60_000;

/**
 * The match a round of the user's tournament is stored as: labelled with the tournament and the
 * round, against the opponent's shown name, with their team sheet (the Pokémon the dex knows,
 * each once) and the games. `order` is the round's place among the user's rounds.
 */
export const toRoundMatch = (
	entry: ITournamentEntryRecord,
	round: ILimitlessRound,
	order: number,
	opponent: LimitlessStanding | undefined,
	knownSpecies: Set<string>
): IRoundMatch => {
	const seen = new Set<string>();
	const opponentTeam = (opponent?.decklist ?? []).flatMap((member) => {
		const speciesId = limitlessSpeciesId(member.id);
		if (!knownSpecies.has(speciesId) || seen.has(speciesId)) {
			return [];
		}
		seen.add(speciesId);
		return [
			{
				speciesId,
				item: member.item,
				ability: member.ability,
				nature: member.nature,
				moves: (member.attacks ?? []).slice(0, MAX_MOVES),
			},
		];
	});
	return {
		userId: entry.userId,
		teamId: entry.teamId,
		formatId: entry.formatId,
		tournamentId: entry.tournamentId,
		source: entry.source,
		roundKey: round.key,
		roundLabel: `${entry.name} · ${round.label}`.slice(0, MAX_LABEL),
		opponentName: (opponent?.name.trim() || round.opponent).slice(0, MAX_LABEL),
		bestOf: round.bestOf,
		result: round.result,
		games: round.games,
		playedAt: new Date(entry.startsAt.getTime() + order * ROUND_STEP_MS),
		opponentTeam,
	};
};
