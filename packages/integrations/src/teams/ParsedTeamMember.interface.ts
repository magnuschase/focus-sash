import type { StatSpread } from './StatSpread.type';

export interface IParsedTeamMember {
	slot: number;
	/** Species exactly as written in the paste ("Urshifu-Rapid-Strike"). */
	speciesName: string;
	/** Showdown id of the species ("urshifurapidstrike"), matching the species table. */
	speciesId: string;
	nickname: string | null;
	item: string | null;
	ability: string | null;
	nature: string | null;
	evs: StatSpread | null;
	ivs: StatSpread | null;
	moves: string[];
}
