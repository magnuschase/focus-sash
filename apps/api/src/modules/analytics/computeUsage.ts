import type { LeadPair, TeamUsage, UsageRecord } from '@focus-sash/contracts';
import type { MonLookup } from './MonLookup.type';
import type { ITeamGame } from './TeamGame.interface';
import type { ITeamMemberRecord } from './TeamMemberRecord.interface';
import { toPercent } from './toPercent';
import { wilsonLowerBound } from './wilsonLowerBound';

const LEAD_PAIRS_SHOWN = 10;

interface ITally {
	games: number;
	wins: number;
	losses: number;
}

const emptyTally = (): ITally => ({ games: 0, wins: 0, losses: 0 });

const add = (tally: ITally, game: ITeamGame): ITally => ({
	games: tally.games + 1,
	wins: tally.wins + (game.result === 'WIN' ? 1 : 0),
	losses: tally.losses + (game.result === 'LOSS' ? 1 : 0),
});

interface IMemberTally {
	brought: ITally;
	led: ITally;
	mega: ITally;
}

const emptyMemberTally = (): IMemberTally => ({
	brought: emptyTally(),
	led: emptyTally(),
	mega: emptyTally(),
});

const toUsageRecord = (tally: ITally, games: number): UsageRecord => ({
	...tally,
	winPct: toPercent(tally.wins, tally.games),
	usagePct: toPercent(tally.games, games),
});

/**
 * How often each of the six was brought, led and mega evolved, and which pairs led, over the games
 * with a result and the team's picks. A pick counts for the member of the same species, or else of
 * the same base species (a game may name a forme differently from the paste).
 */
export const computeUsage = (
	games: ITeamGame[],
	members: ITeamMemberRecord[],
	mon: MonLookup,
	baseOf: (speciesId: string) => string
): TeamUsage => {
	const played = games.filter((game) => game.result !== null && game.selfPicks.length > 0);
	const memberOf = (speciesId: string) =>
		members.find((member) => member.speciesId === speciesId) ??
		members.find((member) => baseOf(member.speciesId) === baseOf(speciesId));

	const tallies = new Map(members.map((member) => [member.slot, emptyMemberTally()]));
	const pairs = new Map<string, { slots: [number, number]; tally: ITally }>();
	played.forEach((game) => {
		const picked = game.selfPicks.flatMap((pick) => {
			const member = memberOf(pick.speciesId);
			return member ? [{ pick, member }] : [];
		});
		picked.forEach(({ pick, member }) => {
			const tally = tallies.get(member.slot) ?? emptyMemberTally();
			tallies.set(member.slot, {
				brought: add(tally.brought, game),
				led: pick.order <= 2 ? add(tally.led, game) : tally.led,
				mega: pick.megaEvolved ? add(tally.mega, game) : tally.mega,
			});
		});
		const leads = picked
			.filter(({ pick }) => pick.order <= 2)
			.map(({ member }) => member.slot)
			.sort((a, b) => a - b);
		const [first, second] = leads;
		if (first !== undefined && second !== undefined && first !== second) {
			const key = `${first}-${second}`;
			const pair = pairs.get(key) ?? { slots: [first, second], tally: emptyTally() };
			pairs.set(key, { slots: pair.slots, tally: add(pair.tally, game) });
		}
	});

	const bySlot = new Map(members.map((member) => [member.slot, member]));
	const leadPairs = [...pairs.values()].map(({ slots, tally }) => ({
		pair: {
			mons: slots.map((slot) => mon(bySlot.get(slot)?.speciesId ?? '')) as LeadPair['mons'],
			...toUsageRecord(tally, played.length),
		},
		score: wilsonLowerBound(tally.wins, tally.games),
	}));

	return {
		games: played.length,
		members: members.map((member) => {
			const tally = tallies.get(member.slot) ?? emptyMemberTally();
			return {
				mon: mon(member.speciesId),
				brought: toUsageRecord(tally.brought, played.length),
				led: toUsageRecord(tally.led, played.length),
				mega: toUsageRecord(tally.mega, played.length),
			};
		}),
		leadPairs: {
			mostCommon: [...leadPairs]
				.sort((a, b) => b.pair.games - a.pair.games || b.score - a.score)
				.slice(0, LEAD_PAIRS_SHOWN)
				.map(({ pair }) => pair),
			best: [...leadPairs]
				.sort((a, b) => b.score - a.score || b.pair.games - a.pair.games)
				.slice(0, LEAD_PAIRS_SHOWN)
				.map(({ pair }) => pair),
		},
	};
};
