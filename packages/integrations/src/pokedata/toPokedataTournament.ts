import type { LimitlessResult } from '../limitless/LimitlessResult.type';
import type { ILimitlessRound } from '../limitless/LimitlessRound.interface';
import type { LimitlessStanding } from '../limitless/limitlessStanding.schema';
import { parsePokedataDates } from './parsePokedataDates';
import { pokedataSpeciesId } from './pokedataSpeciesId';
import type { PokedataRoster } from './pokedataRoster.schema';
import type { PokedataPlayer, PokedataStandings } from './pokedataStandings.schema';
import type { IPokedataTournament } from './PokedataTournament.interface';

const MASTERS = 'M';

const RESULTS: Record<number, LimitlessResult> = { 3: 'WIN', 1: 'TIE', 0: 'LOSS' };

const playerKey = ({ n, c }: { n: string; c: string | null }) => (c ? `${n} [${c}]` : n);

const toDecklist = (tl: NonNullable<PokedataRoster[number]['tl']>) =>
	tl.map(([, , nature, , ability, name, item, moves]) => ({
		id: pokedataSpeciesId(name),
		name,
		item,
		ability,
		attacks: moves,
		nature,
	}));

/** The bracket halves every round, so its rounds are named by how many are left after them. */
const labelOf = (round: number, swiss: number, lastRound: number) => {
	if (!swiss) {
		return `Round ${round}`;
	}
	if (round <= swiss) {
		return `Swiss R${round}`;
	}
	const size = 2 ** (lastRound - round + 1);
	return size === 2 ? 'Finals' : `Top ${size}`;
};

/**
 * A player's finished rounds. Official rounds are Bo3 but Pokedata only has how each one ended, so
 * like a Limitless round without game scores each is one game with that result. Byes, losses
 * without an opponent and rounds still being played are left out.
 */
const toRounds = (
	{ r }: PokedataPlayer,
	players: Map<number, PokedataPlayer>,
	swiss: number,
	lastRound: number
): ILimitlessRound[] =>
	r.flatMap(([opponentId, points], index): ILimitlessRound[] => {
		const opponent = opponentId === null ? undefined : players.get(opponentId);
		const result = points === null ? undefined : RESULTS[points];
		if (!opponent || !result) {
			return [];
		}
		const round = index + 1;
		return [
			{
				key: String(round),
				round,
				phase: swiss && round > swiss ? 2 : 1,
				label: labelOf(round, swiss, lastRound),
				bestOf: 1,
				opponent: playerKey(opponent),
				result,
				games: [result],
			},
		];
	});

/**
 * A tournament's Masters division from Pokedata's standings and roster files. Being cut after day 1
 * is not a drop, though Pokedata notes both alike; a place in its table is the player's placing.
 */
export const toPokedataTournament = (
	{ tournament, standings: { players } }: PokedataStandings,
	roster: PokedataRoster
): IPokedataTournament => {
	const days = parsePokedataDates(tournament.date);
	if (!days) {
		throw new Error(`Unexpected Pokedata dates: ${tournament.date}`);
	}
	const sheets = new Map(
		roster.filter((entry) => entry.d === MASTERS).map((entry) => [playerKey(entry), entry.tl])
	);
	const byId = new Map(players.map((player) => [player.i, player]));
	const swiss = tournament.day1 + tournament.day2;
	const lastRound = Math.max(0, ...players.map((player) => player.r.length));
	const standings = players.map((player, index): LimitlessStanding => ({
		player: playerKey(player),
		name: player.n,
		placing: index + 1,
		record: { wins: player.s[0], losses: player.s[1], ties: player.s[2] },
		decklist: ((sheet) => (sheet ? toDecklist(sheet) : null))(sheets.get(playerKey(player))),
		drop: player.d === tournament.day1 ? null : player.d,
	}));
	return {
		...days,
		name: tournament.title,
		standings,
		rounds: new Map(
			players.map((player) => [
				playerKey(player).toLowerCase(),
				toRounds(player, byId, swiss, lastRound),
			])
		),
	};
};
