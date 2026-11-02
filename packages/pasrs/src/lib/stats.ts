// ===================== stats.ts =====================
import { ci, type PlayerGame } from "./perspective";
import type { FormsTable, TeamMon } from "./types";

const countCI = (xs: string[], v: string) =>
  xs.filter((x) => x !== "" && ci(x, v)).length;
const wins = (gs: PlayerGame[]) => gs.filter((x) => ci(x.result, "win"));
const stripMega = (s: string) => s.split("-Mega").join("");
const stripMegaAll = (s: string) =>
  s.split("-Mega-Y").join("").split("-Mega-X").join("").split("-Mega").join("");
const byKeys =
  <T>(...keys: ((a: T, b: T) => number)[]) =>
  (a: T, b: T) => {
    for (const k of keys) {
      const d = k(a, b);
      if (d) return d;
    }
    return 0;
  };

/** Display like the sheet's "(" & LEFT(x,3) & "%)". Verify rounding against a 2-of-3 case. */
export const pctLabel = (x: number | "" | "N/A") =>
  x === "" || x === "N/A" ? "" : `(${String(Math.round(x)).slice(0, 3)}%)`;

export function overall(gs: PlayerGame[]) {
  const w = gs.filter((x) => ci(x.result, "win")).length,
    l = gs.filter((x) => ci(x.result, "loss")).length;
  const ots = gs.filter((x) => x.ots),
    cts = gs.filter((x) => !x.ots);
  const otsW = wins(ots).length,
    ctsW = wins(cts).length;
  return {
    played: w + l,
    wins: w,
    losses: l,
    winPct: w / (w + l),
    ots: {
      games: ots.length,
      wins: otsW,
      winPct: ots.length ? (100 * otsW) / ots.length : "N/A",
    },
    cts: {
      games: cts.length,
      wins: ctsW,
      winPct: cts.length ? (100 * ctsW) / cts.length : "N/A",
    },
  };
}

/** Report D5:H10 (brought) and D14:H19 (led) */
export function usage(
  gs: PlayerGame[],
  team: TeamMon[],
  field: "playerUsed" | "playerLeads",
) {
  const played = overall(gs).played,
    W = wins(gs);
  return team.map((m) => {
    const name = stripMega(m.species);
    const used = gs.reduce((n, x) => n + countCI(x[field], name), 0);
    const won = W.reduce((n, x) => n + countCI(x[field], name), 0);
    return {
      mon: name,
      used,
      won,
      winrate: used ? (100 * won) / used : ("N/A" as const),
      usage: (100 * used) / played,
    };
  });
}

/** Report J5:L10. QUIRK: compares "Charizard-Y-Mega" to paste species -> always 0 unless fixMega */
export function megaStats(gs: PlayerGame[], team: TeamMon[], fixMega = false) {
  const match = (mega: string, species: string) =>
    fixMega
      ? mega !== "" &&
        ci(
          stripMegaAll(mega.replace(/-[XY]-Mega$/, "-Mega")),
          stripMegaAll(species),
        )
      : ci(mega, species);
  return team.map((m) => {
    const used = gs.filter((x) => match(x.playerMega, m.species)).length;
    const won = wins(gs).filter((x) => match(x.playerMega, m.species)).length;
    return {
      mon: m.species,
      used,
      won,
      winrate: used ? (100 * won) / used : ("N/A" as const),
    };
  });
}

/** Lead Combo Reporting: 15 pairs in paste order; QUERY '=' is case-SENSITIVE */
export function leadCombos(gs: PlayerGame[], team: TeamMon[]) {
  const names = team.map((m) => stripMegaAll(m.species.trim()));
  const rows: {
    a: string;
    b: string;
    led: number;
    won: number;
    pct: number | "";
  }[] = [];
  for (let i = 0; i < names.length; i++)
    for (let j = i + 1; j < names.length; j++) {
      const a = names[i],
        b = names[j];
      const hit = gs.filter(
        (x) => x.playerLeads.includes(a) && x.playerLeads.includes(b),
      );
      const won = hit.filter((x) => x.result === "Win").length;
      rows.push({
        a,
        b,
        led: hit.length,
        won,
        pct: hit.length ? won / hit.length : "",
      });
    }
  return {
    table: rows,
    mostCommon: [...rows].sort((x, y) => y.led - x.led),
    mostWins: [...rows].sort(
      byKeys(
        (x, y) => y.won - x.won,
        (x, y) => y.led - x.led,
      ),
    ),
  };
}

/** OpponentData + Matchup Stats */
export function matchups(gs: PlayerGame[], minGames = 3) {
  const all = [...new Set(gs.flatMap((x) => x.oppSix).filter(Boolean))].sort(
    (a, b) => a.localeCompare(b, undefined, { sensitivity: "base" }),
  );
  const W = wins(gs);
  const table = all.map((mon) => {
    const present = gs.reduce((n, x) => n + countCI(x.oppSix, mon), 0);
    const faced = gs.reduce((n, x) => n + countCI(x.oppUsed, mon), 0);
    const beaten = W.reduce((n, x) => n + countCI(x.oppUsed, mon), 0);
    return {
      mon,
      present,
      faced,
      beaten,
      winrate: faced ? (100 * beaten) / faced : ("" as const),
      attendance: present ? (100 * faced) / present : ("" as const),
    };
  });
  const num = (v: number | "") => (v === "" ? -Infinity : v);
  const f = table.filter((r) => r.faced > minGames),
    p = table.filter((r) => r.present > minGames);
  return {
    table,
    best: [...f]
      .sort(
        byKeys(
          (a, b) => num(b.winrate) - num(a.winrate),
          (a, b) => b.faced - a.faced,
        ),
      )
      .slice(0, 5),
    worst: [...f]
      .sort(
        byKeys(
          (a, b) => num(a.winrate) - num(b.winrate),
          (a, b) => b.faced - a.faced,
        ),
      )
      .slice(0, 5),
    highestAttendance: [...p]
      .sort(
        byKeys(
          (a, b) => num(b.attendance) - num(a.attendance),
          (a, b) => b.present - a.present,
        ),
      )
      .slice(0, 8),
    lowestAttendance: [...p]
      .sort(
        byKeys(
          (a, b) => num(a.attendance) - num(b.attendance),
          (a, b) => b.present - a.present,
        ),
      )
      .slice(0, 8),
  };
}

/** Move Data TABLE: only the 4 paste moves per mon, player side only, keyed by battle nickname */
export function moveUsage(
  gs: PlayerGame[],
  team: TeamMon[],
  forms: FormsTable,
) {
  const formKey = (s: string) => Object.keys(forms).find((k) => ci(k, s));
  return team.map((m) => {
    const species = m.species.trim(),
      display = m.display.trim();
    const fk = formKey(species);
    const lookup =
      display === species
        ? stripMega((fk && forms[fk].moves) || species)
        : display;
    return {
      mon: lookup,
      moves: m.moves
        .map((mv) => mv?.trim() ?? "")
        .map((move) => ({
          move,
          count: gs.reduce(
            (n, x) =>
              n +
              x.playerMoves
                .filter((t) => ci(t.mon, lookup) && ci(t.move, move))
                .reduce((s, t) => s + t.count, 0),
            0,
          ),
        })),
    };
  });
}

/** Base Bo3 Data + MBM Data + Match by Match */
export function matchByMatch(gs: PlayerGame[]) {
  const bo3 = gs.filter((x) => x.bo3);
  let id = 1;
  const withSet = bo3.map((x, i) => {
    if (i > 0 && bo3[i - 1].lastGameOfSet !== false) id++; // =IF(prev = "no", same, +1)
    return { ...x, setId: id };
  });
  const sets = [...new Set(withSet.map((x) => x.setId))]
    .map((setId) => {
      const rows = withSet.filter((x) => x.setId === setId);
      const last = rows.find((x) => x.lastGameOfSet);
      const byNum = (n: number) => rows.find((x) => x.gameNumber === n);
      const g1 = byNum(1);
      const resultString = g1 // QUIRK: no G1 -> whole string blank
        ? [g1, byNum(2), byNum(3)]
            .filter(Boolean)
            .map((x) => x!.result.charAt(0))
            .join(" ")
        : "";
      return {
        setId,
        resultString,
        opponent: last?.opponent ?? "",
        oppSix: last?.oppSix ?? [],
        result: last?.result ?? "",
        links: [1, 2, 3].map((n) => byNum(n)?.url ?? "n/a"),
      };
    })
    .filter((s) => s.resultString !== "");
  return { games: withSet, sets };
}

/** GBG DASHBOARD filters (QUERY '=' is case-sensitive) */
export interface GbgFilter {
  result?: "Win" | "Loss";
  oppOnTeam?: string;
  oppLead?: string;
  oppBack?: string;
  playerUsed?: string;
  playerLead?: string;
  playerBack?: string;
  playerMega?: string;
  ots?: "OTS" | "CTS";
  minOppElo?: string;
}
export function filterGames(gs: PlayerGame[], f: GbgFilter) {
  return gs.filter(
    (x) =>
      x.result !== "" &&
      (!f.result || x.result === f.result) &&
      (!f.oppOnTeam || x.oppSix.includes(f.oppOnTeam)) &&
      (!f.oppLead || x.oppLeads.includes(f.oppLead)) &&
      (!f.oppBack || x.oppBack.includes(f.oppBack)) &&
      (!f.playerUsed || x.playerUsed.includes(f.playerUsed)) &&
      (!f.playerLead || x.playerLeads.includes(f.playerLead)) &&
      (!f.playerBack || x.playerBack.includes(f.playerBack)) &&
      (!f.playerMega || x.playerMega === f.playerMega) &&
      (!f.ots || (f.ots === "OTS" ? x.ots : !x.ots)) &&
      (!f.minOppElo || x.oppStartElo >= f.minOppElo), // QUIRK: string comparison, as in QUERY
  );
}
