// ===================== types.ts =====================
export type Side = 1 | 2;
export interface MoveTally {
  mon: string;
  move: string;
  count: number;
} // mon = in-battle NICKNAME
export interface RawGame {
  url: string;
  format: string;
  uploadtime: number;
  p1: string;
  p2: string;
  team1: string[];
  team2: string[]; // from |poke| (team preview names)
  winner?: Side;
  p1Mega?: string;
  p2Mega?: string; // e.g. "Charizard-Y-Mega"
  p1Tera?: { mon: string; type: string };
  p2Tera?: { mon: string; type: string };
  p1Leads: string[];
  p2Leads: string[];
  p1Used: string[];
  p2Used: string[]; // order of first switch-in (normalized names)
  ots: boolean;
  rated: boolean;
  elo: { p1Start: string; p2Start: string; p1End: string; p2End: string }; // "?" rated w/o result, "---" unrated
  bo3: boolean;
  gameNumber: number | null;
  lastGameOfSet: boolean | null;
  p1Moves: MoveTally[];
  p2Moves: MoveTally[];
}
export interface TeamMon {
  display: string;
  nickname: string;
  species: string;
  item: string;
  ability?: string;
  tera?: string;
  moves: string[];
  evs?: string;
}
/** Export of the hidden "Forms" tab: Full -> { simple, moves } */
export type FormsTable = Record<string, { simple: string; moves: string }>;

/** Minimal fetch shape the lib needs; the global `fetch` satisfies it. */
export type FetchImpl = (url: string) => Promise<{ json(): Promise<any> }>;
/** Optional network injection (defaults to the global `fetch`, i.e. the original behaviour). */
export interface NetOptions {
  fetchImpl?: FetchImpl;
}
