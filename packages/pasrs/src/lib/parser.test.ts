import { describe, expect, it } from "vitest";
import { fetchReplay, parseReplay } from "./parser";
import { listReplayFixtures, readReplayFixture } from "../testing/fixtures";
import { mapFetch } from "../testing/fakeLogs";

const parse = (lines: string[], format = "gen9vgc2025regg") =>
  parseReplay({ log: lines.join("\n"), format, uploadtime: 0 }, "https://replay.pokemonshowdown.com/test");

const PLAYERS = ["|player|p1|Alice|1|", "|player|p2|Bob|2|"];

describe("Illusion (|replace|) handling", () => {
  it("decoy that was a LEAD: removed from leads, Zoroark appended, decoy pushed to used again (QUIRK)", () => {
    const r = parse([
      ...PLAYERS,
      "|switch|p1a: Incineroar|Incineroar, L50, M|100/100",
      "|switch|p1b: Garchomp|Garchomp, L50, F|100/100",
      "|move|p2a: Raichu|Thunderbolt|p1a: Incineroar",
      "|-damage|p1a: Incineroar|60/100",
      "|replace|p1a: Zoroark|Zoroark-Hisui, L50, F",
    ]);
    expect(r.p1Leads).toEqual(["Garchomp", "Zoroark-Hisui"]);
    expect(r.p1Used).toEqual(["Incineroar", "Garchomp", "Incineroar"]); // decoy listed twice, as in the sheet
  });

  it("decoy that was NOT a lead but already used: Zoroark appended to used", () => {
    const r = parse([
      ...PLAYERS,
      "|switch|p1a: Charizard|Charizard, L50|100/100",
      "|switch|p1b: Garchomp|Garchomp, L50|100/100",
      "|switch|p1a: Incineroar|Incineroar, L50|100/100",
      "|-damage|p1a: Incineroar|50/100",
      "|replace|p1a: Zoroark|Zoroark-Hisui, L50",
    ]);
    expect(r.p1Leads).toEqual(["Charizard", "Garchomp"]);
    expect(r.p1Used).toEqual(["Charizard", "Garchomp", "Incineroar", "Zoroark-Hisui"]);
  });

  it("works for player 2 and uses the slot (p2b) to find the damaged decoy", () => {
    const r = parse([
      ...PLAYERS,
      "|switch|p2a: Raichu|Raichu, L50|100/100",
      "|switch|p2b: Gholdengo|Gholdengo, L50|100/100",
      "|-damage|p2b: Gholdengo|10/100",
      "|replace|p2b: Zoroark|Zoroark, L50",
    ]);
    expect(r.p2Leads).toEqual(["Raichu", "Zoroark"]);
  });

  it("a |replace| with no earlier |-damage| on that slot changes nothing and does not hang", () => {
    const r = parse([
      ...PLAYERS,
      "|switch|p1a: Charizard|Charizard, L50|100/100",
      "|replace|p1a: Zoroark|Zoroark, L50",
    ]);
    expect(r.p1Leads).toEqual(["Charizard"]);
    expect(r.p1Used).toEqual(["Charizard"]);
  });
});

describe("-mega handling", () => {
  const withMega = (stone: string, nick = "Charizard") =>
    parse([
      ...PLAYERS,
      `|switch|p1a: ${nick}|Charizard, L50, M|100/100`,
      `|-mega|p1a: ${nick}|Charizard|${stone}`,
    ]);

  it("stone ending in Y -> -Y-Mega", () => expect(withMega("Charizardite Y").p1Mega).toBe("Charizard-Y-Mega"));
  it("stone ending in X -> -X-Mega", () => expect(withMega("Charizardite X").p1Mega).toBe("Charizard-X-Mega"));
  it("no X/Y -> plain -Mega", () => {
    const r = parse([...PLAYERS, "|switch|p2a: Venusaur|Venusaur, L50|100/100", "|-mega|p2a: Venusaur|Venusaur|Venusaurite"]);
    expect(r.p2Mega).toBe("Venusaur-Mega");
    expect(r.p1Mega).toBeUndefined();
  });
  it("resolves the real species through the in-battle nickname", () => {
    expect(withMega("Charizardite X", "Zard").p1Mega).toBe("Charizard-X-Mega");
  });
  it("mega-form switch names are normalised so the mon is not counted twice", () => {
    const r = parse([
      ...PLAYERS,
      "|switch|p1a: Charizard|Charizard, L50|100/100",
      "|switch|p1a: Charizard|Charizard-Mega-Y, L50|100/100",
    ]);
    expect(r.p1Used).toEqual(["Charizard"]);
  });
});

describe("OTS detection", () => {
  const agree = (n: number) =>
    Array.from({ length: n }, (_, i) => `|-message|${i ? "Bob" : "Alice"} has agreed to open team sheets.`);

  it("two agreements -> OTS", () => expect(parse([...PLAYERS, ...agree(2)]).ots).toBe(true));
  it("one agreement -> not OTS", () => expect(parse([...PLAYERS, ...agree(1)]).ots).toBe(false));
  it("no agreements -> not OTS", () => expect(parse([...PLAYERS]).ots).toBe(false));
  it("Bo3 + rated forces OTS without any agreement lines", () => {
    expect(parse([...PLAYERS, "|rated|"], "gen9vgc2025regg (Bo3)").ots).toBe(true);
  });
  it("Bo3 unrated is not forced", () => expect(parse([...PLAYERS], "gen9vgc2025regg (Bo3)").ots).toBe(false));
  it("rated Bo1 is not forced", () => expect(parse([...PLAYERS, "|rated|"]).ots).toBe(false));
});

describe("ELO from |raw|", () => {
  it("decodes HTML entities in the player name before matching p1/p2", () => {
    const r = parse([
      "|player|p1|Rock & Roll|1|",
      "|player|p2|O'Brien|2|",
      "|rated|",
      "|win|Rock & Roll",
      "|raw|Rock &amp; Roll's rating: 1065 &rarr; <strong>1088</strong><br />(+23 for winning)",
      "|raw|O&#39;Brien's rating: 1000 &rarr; <strong>977</strong><br />(-23 for losing)",
    ]);
    expect(r.elo).toEqual({ p1Start: "1065", p1End: "1088", p2Start: "1000", p2End: "977" });
    expect(r.winner).toBe(1);
  });

  it("ignores |raw| lines that are not rating lines", () => {
    const r = parse([...PLAYERS, "|rated|", "|raw|<div class=\"broadcast-blue\">hello</div>"]);
    expect(r.elo.p1Start).toBe("?"); // rated but no rating line -> "?"
  });

  it("rated without a rating line -> '?', unrated -> '---'", () => {
    expect(parse([...PLAYERS, "|rated|"]).elo).toEqual({ p1Start: "?", p2Start: "?", p1End: "?", p2End: "?" });
    expect(parse([...PLAYERS]).elo).toEqual({ p1Start: "---", p2Start: "---", p1End: "---", p2End: "---" });
  });
});

describe("URL handling", () => {
  it("strips ?p2 before appending .json and from RawGame.url", async () => {
    const calls: string[] = [];
    const base = "https://replay.pokemonshowdown.com/gen9vgc2025regg-123";
    const fetchImpl = mapFetch({ [`${base}.json`]: { log: PLAYERS.join("\n"), format: "gen9vgc2025regg", uploadtime: 1 } }, calls);
    const raw = await fetchReplay(`${base}?p2`, { fetchImpl });
    expect(calls).toEqual([`${base}.json`]);
    expect(raw.url).toBe(base);
    expect(raw.p1).toBe("Alice");
  });

  it("leaves other query strings alone", async () => {
    const calls: string[] = [];
    const fetchImpl = mapFetch({ "https://x/y?foo.json": { log: "", format: "f", uploadtime: 0 } }, calls);
    await fetchReplay("https://x/y?foo", { fetchImpl });
    expect(calls).toEqual(["https://x/y?foo.json"]);
  });
});

describe("Bo3 game number / last game of set", () => {
  const bestOf = (n: number) => `|uhtml|bestof|<h2><strong>Game ${n}</strong> of 3</h2>`;
  const BO3 = "gen9vgc2025regg (Bo3)";

  it("reads the game number from the banner (character 17 of the html)", () => {
    expect(parse([...PLAYERS, bestOf(1)], BO3).gameNumber).toBe(1);
    expect(parse([...PLAYERS, bestOf(2)], BO3).gameNumber).toBe(2);
  });
  it("game 1 and 2 are not last by default; game 3 is", () => {
    expect(parse([...PLAYERS, bestOf(1), "|win|Alice"], BO3).lastGameOfSet).toBe(false);
    expect(parse([...PLAYERS, bestOf(2), "|win|Alice"], BO3).lastGameOfSet).toBe(false);
    expect(parse([...PLAYERS, bestOf(3), "|win|Alice"], BO3).lastGameOfSet).toBe(true);
  });
  it("a rating line (ladder set decided) marks the last game", () => {
    const r = parse([...PLAYERS, bestOf(2), "|rated|", "|win|Alice", "|raw|Alice's rating: 1000 &rarr; <strong>1010</strong><br />"], BO3);
    expect(r.lastGameOfSet).toBe(true);
  });

  // Synthetic progress table in the shape the parser expects (left name, right name directly before
  // </tr>, then a second row whose cells hold the "fa fa-circle" markers).
  const table = (leftHasPoint: boolean) =>
    '|html|<table width="100%"><tr><td align="left">Alice</td><td align="right">Bob</tr>' +
    `<tr><td align="left"><i class="fa ${leftHasPoint ? "fa-circle" : "fa-circle-o"}"></i></td>` +
    `<td align="right"><i class="fa ${leftHasPoint ? "fa-circle-o" : "fa-circle"}"></i></td></tr></table>`;

  it("game 2: the player with the point winning ends the set", () => {
    expect(parse([...PLAYERS, bestOf(2), table(true), "|win|Alice"], BO3).lastGameOfSet).toBe(true);
    expect(parse([...PLAYERS, bestOf(2), table(false), "|win|Bob"], BO3).lastGameOfSet).toBe(true);
  });
  it("game 2: the player without the point winning does not end the set", () => {
    expect(parse([...PLAYERS, bestOf(2), table(true), "|win|Bob"], BO3).lastGameOfSet).toBe(false);
  });

  it("non-Bo3 replays have null game number and null last-game flag", () => {
    const r = parse([...PLAYERS, bestOf(2), "|win|Alice"]);
    expect(r.bo3).toBe(false);
    expect(r.gameNumber).toBeNull();
    expect(r.lastGameOfSet).toBeNull();
  });
});

describe("misc parsing", () => {
  it("keeps the first |player| name for each side (later re-joins do not overwrite)", () => {
    const r = parse(["|player|p1|Alice|1|", "|player|p2|Bob|2|", "|player|p1|Mallory|1|"]);
    expect(r.p1).toBe("Alice");
  });
  it("leads are the first two distinct switch-ins; used keeps order of first appearance (max 4)", () => {
    const sw = (n: string) => `|switch|p1a: ${n}|${n}, L50|100/100`;
    const r = parse([...PLAYERS, sw("A"), sw("B"), sw("A"), sw("C"), sw("D"), sw("E")]);
    expect(r.p1Leads).toEqual(["A", "B"]);
    expect(r.p1Used).toEqual(["A", "B", "C", "D"]);
  });
  it("tallies moves per battle nickname", () => {
    const r = parse([...PLAYERS, "|move|p1a: Zard|Heat Wave|p2a: x", "|move|p1a: Zard|Heat Wave|p2a: x", "|move|p1b: Zard|Protect|p1b: Zard"]);
    expect(r.p1Moves).toEqual([
      { mon: "Zard", move: "Heat Wave", count: 2 },
      { mon: "Zard", move: "Protect", count: 1 },
    ]);
  });
});

// Snapshot every committed real replay (fixtures/replays/*.json). A snapshot diff after touching the
// parser shows exactly which games changed. Skipped until fixtures exist.
const fixtures = listReplayFixtures();
describe.skipIf(!fixtures.length)("parseReplay snapshots (fixtures/replays)", () => {
  it.each(fixtures)("%s", (file) => {
    const id = file.replace(/\.json$/, "");
    expect(parseReplay(readReplayFixture(file), `https://replay.pokemonshowdown.com/${id}`)).toMatchSnapshot();
  });
});
