// ===================== team.ts (importteam, operating on parsed JSON) =====================
import type { NetOptions, TeamMon } from "./types";

export async function importTeam(
  pasteUrl: string,
  opts?: NetOptions,
): Promise<TeamMon[]> {
  const doFetch = opts?.fetchImpl ?? ((u: string) => fetch(u));
  const { paste } = await (await doFetch(pasteUrl + "/json")).json();
  const NL = "\r\n";
  const blocks = (paste as string).split(NL + NL);
  if (blocks[0] === "") blocks.shift();
  return blocks.slice(0, 6).map((b) => {
    let name = b.includes("(M)")
      ? b.split(" (M)").join("")
      : b.includes("(F)")
        ? b.split(" (F)").join("")
        : b;
    if (name.includes(NL)) name = name.split(NL).join(""); // QUIRK kept from original
    name = name.includes(" @")
      ? name.split(" @")[0]
      : name.split(" Ability")[0];
    if (name.includes("(")) name = name.split("(")[1].split(")")[0];
    if (name.includes("Terapagos")) name = "Terapagos";
    else if (name.includes("Zamazenta")) name = "Zamazenta-Crowned";
    else if (name.includes("Zacian")) name = "Zacian-Crowned";
    else if (name.includes("Palafin")) name = "Palafin";
    name = name.trim();
    const first = b.split(NL)[0].split("(M)").join("").split("(F)").join("");
    const nickname = first.includes("(") ? first.split("(")[0].trim() : "";
    const head = b.split("Tera: ")[0];
    const item = head.includes("@ ")
      ? (head.split("@ ")[1]?.split(NL)[0].trim() ?? "")
      : "";
    const moves = b.split(NL + "- ");
    if (moves[4]) moves[4] = moves[4].split(NL).join("");
    return {
      display: nickname || name,
      nickname,
      species: name,
      item,
      ability: b.split("Ability: ")[1]?.split(NL)[0].trim(),
      tera: b.split("Tera Type: ")[1]?.split(NL)[0].trim(),
      moves: [moves[1], moves[2], moves[3], moves[4]].map((m) => m ?? ""),
      evs: b.split("EVs: ")[1]?.split(NL)[0].trim(),
    };
  });
}
