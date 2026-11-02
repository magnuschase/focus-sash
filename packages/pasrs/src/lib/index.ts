// ===================== index.ts =====================
import { fetchReplay } from "./parser";
import { toPlayerGame } from "./perspective";
import {
  leadCombos,
  matchByMatch,
  matchups,
  megaStats,
  moveUsage,
  overall,
  usage,
} from "./stats";
import { importTeam } from "./team";
import type { FormsTable, NetOptions } from "./types";

export * from "./types";
export * from "./parser";
export * from "./perspective";
export * from "./stats";
export * from "./team";

export async function buildReport(
  urls: string[],
  altNames: string[],
  pasteUrl: string,
  forms: FormsTable,
  opts?: NetOptions,
) {
  const raws = await Promise.all(urls.map((u) => fetchReplay(u, opts)));
  const games = raws.map((r, i) => toPlayerGame(r, altNames, i + 1));
  const team = await importTeam(pasteUrl, opts);
  return {
    games, // Game By Game
    overall: overall(games),
    usage: usage(games, team, "playerUsed"),
    leadUsage: usage(games, team, "playerLeads"),
    mega: megaStats(games, team),
    leadCombos: leadCombos(games, team),
    matchups: matchups(games),
    moves: moveUsage(games, team, forms),
    matches: matchByMatch(games), // Match by Match
  };
}

export type Report = Awaited<ReturnType<typeof buildReport>>;
