import { describe, expect, it } from "vitest";
import type { PlayerGame } from "./perspective";
import {
  filterGames,
  leadCombos,
  matchByMatch,
  matchups,
  moveUsage,
  overall,
  pctLabel,
  usage,
} from "./stats";
import type { TeamMon } from "./types";

const pg = (o: Partial<PlayerGame> = {}): PlayerGame => ({
  gameNum: 1,
  url: "u",
  player: "me",
  opponent: "opp",
  side: 1,
  result: "Win",
  playerSix: [],
  oppSix: [],
  playerUsed: ["", "", "", ""],
  playerLeads: ["", ""],
  playerBack: ["", ""],
  oppLeads: ["", ""],
  oppBack: ["", ""],
  oppUsed: ["", "", "", ""],
  playerMega: "",
  oppMega: "",
  ots: true,
  bo3: false,
  gameNumber: null,
  lastGameOfSet: null,
  playerElo: "--- -> ---",
  oppStartElo: "---",
  playerMoves: [],
  ...o,
});

const mon = (species: string, moves: string[] = ["", "", "", ""], display = species): TeamMon => ({
  display,
  nickname: display === species ? "" : display,
  species,
  item: "",
  moves,
});

// results the type does not allow but a sheet could contain
const odd = (r: string) => r as PlayerGame["result"];

describe("pctLabel", () => {
  it("rounds to a whole number in parentheses", () => {
    expect(pctLabel(52)).toBe("(52%)");
    expect(pctLabel(0)).toBe("(0%)");
    expect(pctLabel(100)).toBe("(100%)");
    expect(pctLabel(14.2857)).toBe("(14%)");
  });
  // The sheet's "(" & LEFT(x,3) & "%)" would show "(66.%)" for 2 of 3; the lib rounds. See NOTES.md.
  it("2 of 3 rounds up (the sheet's LEFT(x,3) would truncate)", () => {
    expect(pctLabel((100 * 2) / 3)).toBe("(67%)");
  });
  it("is blank for blank / N/A", () => {
    expect(pctLabel("")).toBe("");
    expect(pctLabel("N/A")).toBe("");
  });
});

describe("COUNTIF-style matching is case-insensitive", () => {
  it("overall counts results regardless of case", () => {
    const o = overall([pg({ result: odd("win") }), pg({ result: odd("LOSS") }), pg({ result: "Win" })]);
    expect(o).toMatchObject({ played: 3, wins: 2, losses: 1 });
  });

  it("usage counts 'charizard' for a 'Charizard' team mon, and 'win' results as wins", () => {
    const u = usage(
      [pg({ playerUsed: ["charizard", "", "", ""], result: odd("win") }), pg({ playerUsed: ["CHARIZARD", "", "", ""], result: "Loss" })],
      [mon("Charizard")],
      "playerUsed",
    );
    expect(u[0]).toMatchObject({ used: 2, won: 1 });
    expect(u[0].winrate).toBe(50);
    expect(u[0].usage).toBe(100);
  });

  it("usage strips -Mega from the team species before matching", () => {
    const u = usage([pg({ playerUsed: ["Charizard", "", "", ""] })], [mon("Charizard-Mega")], "playerUsed");
    expect(u[0]).toMatchObject({ mon: "Charizard", used: 1 });
  });

  it("blank slots never match", () => {
    expect(usage([pg()], [mon("")], "playerUsed")[0].used).toBe(0);
  });

  it("matchups: present/faced/beaten ignore case; winrate is 'blank' when never faced", () => {
    const m = matchups([
      pg({ oppSix: ["Incineroar", "Baxcalibur"], oppUsed: ["incineroar", "", "", ""], result: "Win" }),
      pg({ oppSix: ["incineroar"], oppUsed: ["INCINEROAR", "", "", ""], result: "Loss" }),
    ]);
    const inc = m.table.find((r) => r.mon === "Incineroar")!;
    expect(inc).toMatchObject({ present: 2, faced: 2, beaten: 1, winrate: 50, attendance: 100 });
    const bax = m.table.find((r) => r.mon === "Baxcalibur")!;
    expect(bax).toMatchObject({ present: 1, faced: 0, beaten: 0, winrate: "", attendance: 0 });
  });

  it("moveUsage matches nickname and move names ignoring case", () => {
    const r = moveUsage(
      [pg({ playerMoves: [{ mon: "charizard", move: "heat wave", count: 3 }, { mon: "Charizard", move: "Protect", count: 2 }] })],
      [mon("Charizard", ["Heat Wave", "Protect", "", ""])],
      {},
    );
    expect(r[0].mon).toBe("Charizard");
    expect(r[0].moves.map((m) => m.count)).toEqual([3, 2, 0, 0]);
  });

  it("moveUsage looks a nicknamed mon up by its nickname, and a form by the forms table", () => {
    const forms = { "Ogerpon-Wellspring": { simple: "Ogerpon", moves: "Ogerpon" } };
    const r = moveUsage(
      [pg({ playerMoves: [{ mon: "Ogerpon", move: "Ivy Cudgel", count: 4 }, { mon: "Bulky", move: "Protect", count: 1 }] })],
      [mon("Ogerpon-Wellspring", ["Ivy Cudgel", "", "", ""]), mon("Incineroar", ["Protect", "", "", ""], "Bulky")],
      forms,
    );
    expect(r[0].mon).toBe("Ogerpon");
    expect(r[0].moves[0].count).toBe(4);
    expect(r[1].mon).toBe("Bulky");
    expect(r[1].moves[0].count).toBe(1);
  });
});

describe("QUERY-style matching is case-sensitive", () => {
  const team = [mon("Charizard"), mon("Venusaur")];

  it("leadCombos needs the exact-case name in both lead slots", () => {
    const lower = leadCombos([pg({ playerLeads: ["charizard", "Venusaur"] })], team).table[0];
    expect(lower).toMatchObject({ a: "Charizard", b: "Venusaur", led: 0 });
    const exact = leadCombos([pg({ playerLeads: ["Venusaur", "Charizard"] })], team).table[0];
    expect(exact.led).toBe(1); // order of the two leads does not matter
  });

  it("leadCombos counts a win only for result === 'Win' (while overall/usage are case-insensitive)", () => {
    const gs = [pg({ playerLeads: ["Charizard", "Venusaur"], result: odd("win") })];
    expect(leadCombos(gs, team).table[0]).toMatchObject({ led: 1, won: 0 });
    expect(overall(gs).wins).toBe(1);
  });

  it("filterGames compares names and results case-sensitively", () => {
    const gs = [pg({ playerLeads: ["Charizard", "x"], playerMega: "Charizard-Y-Mega", result: "Win" })];
    expect(filterGames(gs, { playerLead: "Charizard" })).toHaveLength(1);
    expect(filterGames(gs, { playerLead: "charizard" })).toHaveLength(0);
    expect(filterGames(gs, { playerMega: "charizard-y-mega" })).toHaveLength(0);
    expect(filterGames(gs, { result: "Loss" })).toHaveLength(0);
  });

  it("filterGames always drops games without a result and honours OTS/CTS", () => {
    const gs = [pg({ result: "" }), pg({ ots: true }), pg({ ots: false, gameNum: 3 })];
    expect(filterGames(gs, {})).toHaveLength(2);
    expect(filterGames(gs, { ots: "CTS" }).map((g) => g.gameNum)).toEqual([3]);
  });

  it("filterGames compares ELO as TEXT (QUIRK): '999' >= '1000'", () => {
    expect(filterGames([pg({ oppStartElo: "999" })], { minOppElo: "1000" })).toHaveLength(1);
    expect(filterGames([pg({ oppStartElo: "1100" })], { minOppElo: "999" })).toHaveLength(0);
  });
});

describe("Match-by-match set grouping", () => {
  const bo3 = (n: number | null, result: "Win" | "Loss", last: boolean | null, url: string, opponent = "opp") =>
    pg({ bo3: true, gameNumber: n, result, lastGameOfSet: last, url, opponent, oppSix: [opponent + "-mon"] });

  it("a new set starts after every game whose lastGameOfSet is not exactly false", () => {
    const gs = [
      bo3(1, "Win", false, "a1"),
      bo3(2, "Win", true, "a2"),
      pg({ url: "bo1" }), // not Bo3: ignored entirely
      bo3(1, "Win", false, "b1"),
      bo3(2, "Loss", false, "b2"),
      bo3(3, "Win", true, "b3"),
      bo3(1, "Loss", null, "c1"), // null counts as "last" (QUIRK of `!== false`)
      bo3(1, "Win", false, "d1"),
    ];
    const { games, sets } = matchByMatch(gs);
    expect(games.map((g) => g.setId)).toEqual([1, 1, 2, 2, 2, 3, 4]);
    expect(sets.map((s) => [s.setId, s.resultString])).toEqual([
      [1, "W W"],
      [2, "W L W"],
      [3, "L"],
      [4, "W"],
    ]);
    expect(sets[1].links).toEqual(["b1", "b2", "b3"]);
    expect(sets[0].links).toEqual(["a1", "a2", "n/a"]);
  });

  it("opponent / six / result come from the set's last game", () => {
    const { sets } = matchByMatch([bo3(1, "Loss", false, "x1", "first"), bo3(2, "Win", true, "x2", "second")]);
    expect(sets[0]).toMatchObject({ opponent: "second", oppSix: ["second-mon"], result: "Win" });
  });

  it("a set with no game 1 has no result string and is dropped (QUIRK), but still consumes its set id", () => {
    const { sets } = matchByMatch([
      bo3(2, "Loss", false, "m2"),
      bo3(3, "Loss", true, "m3"),
      bo3(1, "Win", true, "n1"),
    ]);
    expect(sets.map((s) => s.setId)).toEqual([2]);
    expect(sets[0].resultString).toBe("W");
  });

  it("games are grouped in the order given (order matters)", () => {
    const a = bo3(1, "Win", false, "1");
    const b = bo3(2, "Win", true, "2");
    expect(matchByMatch([a, b]).sets).toHaveLength(1);
    // swapped: game 2 comes first and is "last", so game 1 starts a new set of its own
    expect(matchByMatch([b, a]).sets.map((s) => s.setId)).toEqual([2]);
  });
});

describe("tie-break ordering", () => {
  // n games where `mon` was faced; the first `won` of them were won. Each game also has the mon on the opposing six.
  const faced = (name: string, n: number, won: number) =>
    Array.from({ length: n }, (_, i) =>
      pg({ oppSix: [name], oppUsed: [name, "", "", ""], result: i < won ? "Win" : "Loss" }),
    );
  const games = [
    ...faced("Alpha", 2, 2),
    ...faced("Bravo", 4, 4),
    ...faced("Charlie", 2, 1),
    ...faced("Delta", 4, 2),
    ...faced("Echo", 2, 2),
  ];

  it("matchups.table is alphabetical", () => {
    expect(matchups(games, 0).table.map((r) => r.mon)).toEqual(["Alpha", "Bravo", "Charlie", "Delta", "Echo"]);
  });

  it("best: win% desc, then faced desc, then table order", () => {
    expect(matchups(games, 0).best.map((r) => r.mon)).toEqual(["Bravo", "Alpha", "Echo", "Delta", "Charlie"]);
  });

  it("worst: win% asc, then faced desc, then table order", () => {
    expect(matchups(games, 0).worst.map((r) => r.mon)).toEqual(["Delta", "Charlie", "Bravo", "Alpha", "Echo"]);
  });

  it("attendance lists: attendance, then present desc, then table order", () => {
    const m = matchups(games, 0);
    expect(m.highestAttendance.map((r) => r.mon)).toEqual(["Bravo", "Delta", "Alpha", "Charlie", "Echo"]);
    expect(m.lowestAttendance.map((r) => r.mon)).toEqual(["Bravo", "Delta", "Alpha", "Charlie", "Echo"]);
  });

  it("minGames is a strict 'greater than' on faced / present", () => {
    expect(matchups(games, 2).best.map((r) => r.mon)).toEqual(["Bravo", "Delta"]);
    expect(matchups(games, 4).best).toEqual([]);
    expect(matchups(games).best).toEqual(matchups(games, 3).best); // default is 3
  });

  it("lists are capped at 5 / 5 / 8 / 8", () => {
    const many = Array.from({ length: 12 }, (_, i) => faced(`M${String(i).padStart(2, "0")}`, 5, 3)).flat();
    const m = matchups(many);
    expect([m.best.length, m.worst.length, m.highestAttendance.length, m.lowestAttendance.length]).toEqual([5, 5, 8, 8]);
  });

  describe("lead combos", () => {
    const team = [mon("A"), mon("B"), mon("C")];
    const lead = (a: string, b: string, result: "Win" | "Loss") => pg({ playerLeads: [a, b], result });
    const gs = [
      lead("A", "B", "Win"),
      lead("A", "B", "Win"),
      lead("A", "C", "Win"),
      lead("A", "C", "Win"),
      lead("A", "C", "Loss"),
      lead("B", "C", "Loss"),
      lead("B", "C", "Loss"),
      lead("B", "C", "Loss"),
    ];
    const lc = leadCombos(gs, team);
    const key = (r: { a: string; b: string }) => r.a + r.b;

    it("table is every pair in team order", () => {
      expect(lc.table.map(key)).toEqual(["AB", "AC", "BC"]);
      expect(lc.table.map((r) => [r.led, r.won])).toEqual([[2, 2], [3, 2], [3, 0]]);
      expect(lc.table[1].pct).toBeCloseTo(2 / 3);
    });
    it("mostCommon: led desc, ties keep table order", () => {
      expect(lc.mostCommon.map(key)).toEqual(["AC", "BC", "AB"]);
    });
    it("mostWins: won desc, then led desc", () => {
      expect(lc.mostWins.map(key)).toEqual(["AC", "AB", "BC"]); // AB and AC both won 2; AC led more
    });
    it("a pair that never led has a blank pct", () => {
      expect(leadCombos([], team).table[0]).toMatchObject({ led: 0, won: 0, pct: "" });
    });
  });
});
