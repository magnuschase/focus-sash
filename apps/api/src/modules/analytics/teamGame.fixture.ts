import type { MatchResult, MatchSource } from '@focus-sash/contracts';
import type { MonLookup } from './MonLookup.type';
import type { ITeamGame } from './TeamGame.interface';
import type { ITeamMemberRecord } from './TeamMemberRecord.interface';

/** Test builder: picks are species ids in order, `*` marks the mega evolution. */
export const teamGame = (
	result: MatchResult | null,
	self: string[],
	opponent: string[] = [],
	{
		six = [],
		matchId,
		matchResult = result,
		bestOf = 1,
		source = 'SHOWDOWN',
		playedAt = '2026-11-01T10:00:00Z',
	}: {
		six?: string[];
		matchId?: string;
		matchResult?: MatchResult | null;
		bestOf?: number;
		source?: MatchSource;
		playedAt?: string;
	} = {}
): ITeamGame => {
	const picks = (names: string[]) =>
		names.map((name, index) => ({
			speciesId: name.replace('*', ''),
			order: index + 1,
			megaEvolved: name.endsWith('*'),
		}));
	const id = `${self.join('')}-${opponent.join('')}-${playedAt}`;
	return {
		gameId: id,
		matchId: matchId ?? id,
		source,
		result,
		matchResult,
		bestOf,
		playedAt: new Date(playedAt),
		selfPicks: picks(self),
		opponentPicks: picks(opponent),
		opponentSix: six,
	};
};

export const member = (
	slot: number,
	speciesId: string,
	values: Partial<ITeamMemberRecord> = {}
): ITeamMemberRecord => ({
	slot,
	speciesId,
	baseSpecies: speciesId.charAt(0).toUpperCase() + speciesId.slice(1),
	nickname: null,
	moves: [],
	...values,
});

export const monLookup: MonLookup = (speciesId) => ({
	speciesId,
	name: speciesId.charAt(0).toUpperCase() + speciesId.slice(1),
	spriteId: speciesId,
});
