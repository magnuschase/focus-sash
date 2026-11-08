import { setHasTypeFunc } from '../engine/engine';
import { BATTLE_STATS } from '../dex/BATTLE_STATS';
import { MOVES } from '../dex/MOVES';
import { POKEDEX } from '../dex/POKEDEX';
import type { BattleStat } from '../model/BattleStat.type';
import type { ICalcMove } from '../model/CalcMove.interface';
import type { ICalcPokemon } from '../model/CalcPokemon.interface';
import { computeMaxHp } from '../stats/computeMaxHp';
import { computeStat } from '../stats/computeStat';
import type { IEngineMove } from './IEngineMove.interface';
import type { IEnginePokemon } from './IEnginePokemon.interface';
import { lockedItemOf } from '../pokemon/lockedItemOf';

const toEngineMove = (move: ICalcMove): IEngineMove => {
	const data = MOVES[move.name];
	const range = data?.hitRange;
	const rangeHits = Array.isArray(range) && range.length === 2 ? move.hits : range;
	return {
		...data,
		name: move.name,
		bp: move.bp,
		type: move.type,
		category: move.category,
		isCrit: move.isCrit,
		isZ: false,
		hits: (range ? rangeHits : 1) as number,
		isDouble: data?.canDouble && move.isDouble ? 1 : 0,
		combinePledge: 0,
		timesAffected: data?.linearAddBP ? move.timesAffected : 0,
		usedOppMoveIndex: move.usedOppMoveIndex,
		getsStellarBoost: false,
		isPlusMove: false,
		painMax: false,
	};
};

const tableOf = <TValue>(value: (stat: BattleStat) => TValue) =>
	Object.fromEntries(BATTLE_STATS.map((stat) => [stat, value(stat)])) as Record<BattleStat, TValue>;

/** What the page's Pokemon() read from its form. */
export const toEnginePokemon = (pokemon: ICalcPokemon): IEnginePokemon => {
	const maxHP = computeMaxHp(pokemon.base.hp, pokemon.sps.hp);
	return {
		name: pokemon.forme,
		type1: pokemon.type1,
		type2: pokemon.type2,
		tera_type: '',
		level: 50,
		maxHP,
		curHP: Math.min(pokemon.currentHp, maxHP),
		HPSPs: pokemon.sps.hp,
		HPEVs: 0,
		HPIVs: 31,
		HPraw: maxHP,
		isDynamax: false,
		gmax_factor: false,
		isTerastalize: false,
		rawStats: tableOf((stat) =>
			computeStat(pokemon.base[stat], pokemon.sps[stat], pokemon.nature, stat)
		),
		boosts: tableOf((stat) => pokemon.boosts[stat]),
		stats: {},
		sps: tableOf((stat) => pokemon.sps[stat]),
		evs: tableOf(() => 0),
		ivs: tableOf(() => 31),
		nature: pokemon.nature,
		ability: pokemon.ability,
		abilityOn: pokemon.abilityOn,
		supremeOverlord: pokemon.supremeOverlord,
		rivalryGender: pokemon.rivalryGender,
		highestStat: -1,
		item: lockedItemOf(pokemon) ?? pokemon.item,
		status: pokemon.status,
		toxicCounter: pokemon.status === 'Badly Poisoned' ? pokemon.toxicCounter : 0,
		moves: pokemon.moves.map(toEngineMove),
		glaiveRushMod: false,
		weight: pokemon.weight,
		canEvolve: POKEDEX[pokemon.species]?.canEvolve ?? false,
		isTransformed: false,
		hasType: setHasTypeFunc,
	};
};
