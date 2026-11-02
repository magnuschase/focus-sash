// ===================== perspective.ts (Base Data cols 106–145) =====================
import type { MoveTally, RawGame, Side } from "./types";

export const ci = (a?: string, b?: string) =>
  (a ?? "").toLowerCase() === (b ?? "").toLowerCase(); // COUNTIF/= are case-insensitive
const g = (a: string[], i: number) => a[i] ?? "";

export interface PlayerGame {
  gameNum: number;
  url: string;
  player: string;
  opponent: string;
  side: Side | "ERROR";
  result: "Win" | "Loss" | "";
  playerSix: string[];
  oppSix: string[];
  playerUsed: string[];
  playerLeads: string[];
  playerBack: string[];
  oppLeads: string[];
  oppBack: string[];
  oppUsed: string[];
  playerMega: string;
  oppMega: string;
  ots: boolean;
  bo3: boolean;
  gameNumber: number | null;
  lastGameOfSet: boolean | null;
  playerElo: string;
  oppStartElo: string;
  playerMoves: MoveTally[];
}

export function toPlayerGame(
  r: RawGame,
  altNames: string[],
  gameNum: number,
): PlayerGame {
  const isAlt = (n: string) => altNames.some((a) => ci(a, n));
  const player = isAlt(r.p1) ? r.p1 : isAlt(r.p2) ? r.p2 : "NULL ERR PLAY";
  const side: Side | "ERROR" = ci(player, r.p1)
    ? 1
    : ci(player, r.p2)
      ? 2
      : "ERROR";
  const one = side === 1; // QUIRK: "ERROR" falls through to p2 branch
  const opponent = ci(r.p2, player) ? r.p1 : r.p2;
  const [mine, theirs] = one ? [r.p1Used, r.p2Used] : [r.p2Used, r.p1Used];
  const [myLeads, oppLeads] = one
    ? [r.p1Leads, r.p2Leads]
    : [r.p2Leads, r.p1Leads];

  let result: PlayerGame["result"] = "";
  if (r.winner === 1 && isAlt(r.p1)) result = "Win";
  else if (r.winner === 1 && isAlt(r.p2)) result = "Loss";
  else if (r.winner === 2 && isAlt(r.p2)) result = "Win";
  else if (r.winner === 2 && isAlt(r.p1)) result = "Loss";

  const playerUsed = [0, 1, 2, 3].map((i) => g(mine, i));
  const oppBack = [g(theirs, 2), g(theirs, 3)];
  const oppL = [g(oppLeads, 0), g(oppLeads, 1)];
  return {
    gameNum,
    url: r.url,
    player,
    opponent,
    side,
    result,
    playerSix: ci(r.p2, player) ? r.team2 : r.team1,
    oppSix: ci(r.p2, opponent) ? r.team2 : r.team1,
    playerUsed,
    playerLeads: [g(myLeads, 0), g(myLeads, 1)],
    playerBack: [playerUsed[2], playerUsed[3]],
    oppLeads: oppL,
    oppBack,
    oppUsed: [...oppL, ...oppBack], // OppMonsUsed = DI:DL
    playerMega: (one ? r.p1Mega : r.p2Mega) ?? "",
    oppMega: (one ? r.p2Mega : r.p1Mega) ?? "",
    ots: r.ots,
    bo3: r.bo3,
    gameNumber: r.gameNumber,
    lastGameOfSet: r.lastGameOfSet,
    playerElo: one
      ? `${r.elo.p1Start} -> ${r.elo.p1End}`
      : `${r.elo.p2Start} -> ${r.elo.p2End}`,
    oppStartElo: one ? r.elo.p2Start : r.elo.p1Start,
    playerMoves: one ? r.p1Moves : r.p2Moves,
  };
}
