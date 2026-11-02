// ===================== parser.ts (REPLAYTODATA) =====================
import type { MoveTally, NetOptions, RawGame, Side } from "./types";

const fixSpecialChars = (s: string) =>
  s
    .replace(/&#39;/g, "'")
    .replace(/&#34;/g, '"')
    .replace(/&amp;/g, "&")
    .replace(/&gt;/g, ">")
    .replace(/&lt;/g, "<")
    .replace(/&apos;/g, "'");

function normalizeSwitchName(n: string): string {
  if (n === "Palafin-Hero") n = "Palafin";
  if (n === "Terapagos-Terastal" || n === "Terapagos-Stellar") n = "Terapagos";
  if (n.includes("-Teal-Tera")) n = "Ogerpon";
  if (n.includes("-Tera")) n = n.replace("-Tera", "");
  if (n.includes("-Mega-Y")) n = n.replace("-Mega-Y", "");
  if (n.includes("-Mega-X")) n = n.replace("-Mega-X", "");
  if (n.includes("-Mega")) n = n.replace("-Mega", "");
  return n;
}
const sideOf = (id: string): Side | null =>
  id.includes("1") ? 1 : id.includes("2") ? 2 : null;

class MoveManager {
  private list: { mon: string; moves: { move: string; count: number }[] }[] =
    [];
  add(mon: string, move: string) {
    let l = this.list.find((x) => x.mon === mon);
    if (!l) {
      l = { mon, moves: [] };
      this.list.push(l);
    }
    const m = l.moves.find((x) => x.move === move);
    m ? m.count++ : l.moves.push({ move, count: 1 });
  }
  flat(): MoveTally[] {
    return this.list.flatMap((l) => l.moves.map((m) => ({ mon: l.mon, ...m })));
  }
}

export async function fetchReplay(
  url: string,
  opts?: NetOptions,
): Promise<RawGame> {
  if (url.endsWith("?p2")) url = url.slice(0, -3);
  const doFetch = opts?.fetchImpl ?? ((u: string) => fetch(u));
  const json = await (await doFetch(url + ".json")).json();
  return parseReplay(json, url);
}

export function parseReplay(
  json: { log: string; format: string; uploadtime: number },
  url: string,
): RawGame {
  const lines = json.log.split("\n");
  let p1 = "",
    p2 = "",
    advantagePlayer = "",
    lastGameOfSet = false,
    setGameCount = "0";
  let winner: Side | undefined,
    rated = false,
    hasELO = false,
    otsAgree = 0;
  const elo = { p1Start: "", p1End: "", p2Start: "", p2End: "" };
  const S = {
    1: {
      team: [] as string[],
      leads: [] as string[],
      used: [] as string[],
      nicks: [] as { real: string; nick: string }[],
      moves: new MoveManager(),
      mega: undefined as string | undefined,
      tera: undefined as { mon: string; type: string } | undefined,
    },
    2: {
      team: [] as string[],
      leads: [] as string[],
      used: [] as string[],
      nicks: [] as { real: string; nick: string }[],
      moves: new MoveManager(),
      mega: undefined as string | undefined,
      tera: undefined as { mon: string; type: string } | undefined,
    },
  };
  const realFromNick = (s: Side, nick: string) => {
    let r: string | undefined;
    for (const n of S[s].nicks) if (n.nick === nick) r = n.real;
    return r; // last match wins (as original)
  };

  for (let i = 0; i < lines.length; i++) {
    const line = lines[i];
    const t = line.split("|");

    if (t[1] === "html" && t[2]?.startsWith("<table width=")) {
      try {
        const left = t[2].split('<td align="left">')[1].split("</td>")[0];
        const right = t[2].split('<td align="right">')[1].split("</tr>")[0];
        const [lt, rt] = t[2].split(right)[1].split('align="right"');
        if (lt?.includes('"fa fa-circle"')) advantagePlayer = left;
        if (rt?.includes('"fa fa-circle"')) advantagePlayer = right;
      } catch {
        /* original would #ERROR the row */
      }
    }
    if (t[1] === "uhtml" && t[2] === "bestof") {
      setGameCount = t[3].charAt(17); // QUIRK: fixed char offset in the html
      if (setGameCount == "3") lastGameOfSet = true;
    }
    if (t[1] === "player") {
      if (t[2] === "p1" && p1 === "") p1 = t[3];
      else if (t[2] === "p2" && p2 === "") p2 = t[3];
    }
    if (t[1] === "poke") {
      const s = t[2] === "p1" ? 1 : t[2] === "p2" ? 2 : null;
      if (s) S[s].team.push(t[3].split(",")[0]);
    }
    if (t[1] === "switch" || t[1] === "drag") {
      const [id, nick] = t[2].split(": ");
      const name = normalizeSwitchName(t[3].split(",")[0]);
      const s = sideOf(id);
      if (s) {
        const P = S[s];
        if (P.leads.length < 2 && !P.leads.includes(name)) P.leads.push(name);
        if (!P.used.includes(name)) {
          P.used.push(name);
          P.nicks.push({ real: name, nick });
        }
      }
    }
    if (t[1] === "-terastallize") {
      const [id, nick] = t[2].split(": ");
      const s = sideOf(id);
      if (s) {
        const r = realFromNick(s, nick);
        if (r) S[s].tera = { mon: r, type: t[3] };
      }
    }
    if (t[1] === "-mega") {
      const [id, nick] = t[2].split(": ");
      const s = sideOf(id);
      const suffix = t[4]?.endsWith("X")
        ? "-X"
        : t[4]?.endsWith("Y")
          ? "-Y"
          : "";
      if (s) {
        const r = realFromNick(s, nick);
        if (r) S[s].mega = `${r}${suffix}-Mega`;
      }
    }
    if (t[1] === "move") {
      const s = sideOf(t[2].split(":")[0]);
      if (s) S[s].moves.add(t[2].split(": ")[1], t[3]); // keyed by NICKNAME
    }
    if (t[1] === "replace") {
      // Illusion (Zoroark) fix-up
      const monid = t[2].split(":")[0];
      const illusionFormal = t[3].split(",")[0];
      const s = sideOf(monid);
      for (let j = i - 1; j >= 0 && s; j--) {
        const pt = lines[j].split("|");
        if (pt[1] === "-damage" && pt[2]?.split(":")[0] === monid) {
          const decoyNick = pt[2].split(": ")[1];
          for (const n of S[s].nicks)
            if (n.nick === decoyNick) {
              const decoy = n.real;
              const li = S[s].leads.indexOf(decoy);
              if (li > -1) {
                S[s].leads.splice(li, 1);
                S[s].leads.push(illusionFormal);
                S[s].used.push(decoy);
              } // QUIRK: pushes decoy again
              else if (S[s].used.includes(decoy))
                S[s].used.push(illusionFormal);
            }
          break;
        }
      }
    }
    if (t[1] === "win") {
      winner = t[2] == p1 ? 1 : 2;
      if (t[2] === advantagePlayer) lastGameOfSet = true;
    }
    if (t[1] === "rated") rated = true;
    if (t[1] === "raw") {
      const sp = (t[2] ?? "").split("'s rating: ");
      if (sp.length > 1) {
        hasELO = true;
        const who = fixSpecialChars(sp[0]);
        const start = sp[1].split(" ")[0];
        const end = t[2].split("<strong>")[1].split("<")[0];
        if (who === p1) {
          elo.p1Start = start;
          elo.p1End = end;
        } else if (who === p2) {
          elo.p2Start = start;
          elo.p2End = end;
        }
      }
    }
    if (line.includes("has agreed to open team sheets")) otsAgree++;
  }

  const bo3 = json.format.includes("(Bo3)");
  const ots = otsAgree === 2 || (bo3 && rated);
  const eloOut = hasELO
    ? elo
    : rated
      ? { p1Start: "?", p2Start: "?", p1End: "?", p2End: "?" }
      : { p1Start: "---", p2Start: "---", p1End: "---", p2End: "---" };

  return {
    url,
    format: json.format,
    uploadtime: json.uploadtime,
    p1,
    p2,
    team1: S[1].team.slice(0, 6),
    team2: S[2].team.slice(0, 6),
    winner,
    p1Mega: S[1].mega,
    p2Mega: S[2].mega,
    p1Tera: S[1].tera,
    p2Tera: S[2].tera,
    p1Leads: S[1].leads,
    p2Leads: S[2].leads,
    p1Used: S[1].used.slice(0, 4),
    p2Used: S[2].used.slice(0, 4),
    ots,
    rated,
    elo: eloOut,
    bo3,
    gameNumber: bo3 ? Number(setGameCount) : null,
    lastGameOfSet: bo3 ? hasELO || lastGameOfSet : null,
    p1Moves: S[1].moves.flat(),
    p2Moves: S[2].moves.flat(),
  };
}
