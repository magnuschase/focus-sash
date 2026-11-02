# Notes: things in `src/lib/` I did not change

The brief says not to touch the calculation logic. These are observations, **not fixes**. Lines marked
`// QUIRK` in the lib are deliberate copies of sheet behaviour and are not repeated here.

Confidence: **H** = read directly from the code, **M** = depends on what the sheet does, **L** = a suspicion.

## What I did change in `src/lib/` (for the record)

Nothing that affects a calculation. Compare `pasrs.ts` (the original, untouched) with `src/lib/`:

- The six files were split out of one concatenated file and referenced each other's symbols with no
  `import`s, so they could not compile. I added `import`/`export` lines, `export const ci`, `export *`
  re-exports in `index.ts`, and a `Report` type alias.
- `fetchReplay`, `importTeam` and `buildReport` take an optional last argument `{ fetchImpl }`
  (default = global `fetch`, i.e. the old behaviour). In `buildReport`, `urls.map(fetchReplay)` became
  `urls.map((u) => fetchReplay(u, opts))`, because `map` would otherwise pass the index as `opts`.

## Observations

1. **(H) `buildReport` ignores `minGames`.** It calls `matchups(games)`, so the best/worst/attendance lists
   always use the default of 3. The Matchups tab calls `matchups(report.games, minGames)` itself.
2. **(H) `buildReport` is all-or-nothing and `fetchReplay` does not check `res.ok`.** `Promise.all` rejects on
   the first failing URL (no progress, no per-URL errors), and a 404 page surfaces as a JSON `SyntaxError`.
   The dashboard fetches each replay itself (progress, per-URL errors), then calls `buildReport` on the
   ones that loaded; its fetch wrapper throws `HTTP 404 ...` instead.
3. **(H) Type: `overall().ots.winPct` / `.cts.winPct` are `string | number`.** The `"N/A"` branch is not
   `as const` (unlike `usage()` / `matchups()`). Harmless at runtime; the app narrows it with `toPct`.
4. **(H) `leadCombos().table[].pct` is a 0-1 fraction; every other percentage is 0-100.** Passing it straight
   to `pctLabel` prints `(0%)` / `(1%)`. The Lead Combos tab multiplies by 100 for display only.
5. **(M) `pctLabel` rounds; the sheet formula `"(" & LEFT(x,3) & "%)"` truncates.** For 2 of 3 the lib gives
   `(67%)`, while `LEFT(66.666..., 3)` is `"66."`, i.e. `(66.%)`. Same for 14.2857 -> `(14%)` vs `(14.%)`.
   Whole-number percentages (52, 50, 80) agree. The `pctLabel` doc comment already asks to verify this;
   `stats.test.ts` pins the current (rounding) behaviour. The Parity tab's "worst[0] ~14%" check passes
   on `(14%)`.
6. **(H) Zero games gives `NaN`.** `overall().winPct` and every `usage().usage` divide by `played`, so with no
   Win/Loss games they are `NaN` and `pctLabel(NaN)` is `"(NaN%)"` (the sheet presumably shows `#DIV/0!`).
7. **(M) `matchups().table` builds its list with a case-sensitive `Set`** but counts case-insensitively
   (`countCI`). If two spellings differing only in case ever appeared (`Incineroar` / `incineroar`) there
   would be two rows with identical counts. I believe Sheets' `UNIQUE` is case-insensitive, which would
   collapse them; I have not verified that, and Showdown species names are consistently cased, so it is
   probably moot.
8. **(L) `parseReplay`: `otsAgree === 2` is strict.** A third "has agreed to open team sheets" line (e.g. a
   re-printed message) would flip OTS to `false`. It matches the script (`numPlayersAgreeToOTS == 2`).

## Open items in the Parity tab (guesses I could not resolve from the code)

The brief fixed the _positions_ of most things but not what each column holds. Everything below is a guess
that is **editable in the Parity tab** (and remembered), so check it once against the real sheet:

- **`Base Data` DC-EF / EP-EQ (PlayerGame).** Only `DI:DL = oppUsed` is known (a comment in
  `perspective.ts`). The rest of `DEFAULT_PLAYER_MAP` in `src/parity/baseDataMap.ts` is a plausible layout.
  Those columns are labelled "(guess)" in mismatches; the Parity tab has a mapping table that shows the
  sheet's own row-2 header next to each column. **If you can paste row 2 of Base Data (DB..ER), I can make
  the map exact.**
- **`Base Data` B-AC, AN-AU, moves block** are _derived_, not guessed: `REPLAYTODATA` returns one array that
  spills from column B, so slot _i_ is column B+_i_ (`B..AC` core, `AD..AG`/`AM` Bo3 extras, `AN..AU` used,
  moves from `AV`). `parity.test.ts` asserts these letters.
- **`Report`**: D5:H10 / D14:H19 assumed `mon, used, won, winrate, usage`; J5:L10 assumed `used, won,
winrate`; E23:E30 assumed `OTS games, wins, losses, win%, CTS games, wins, losses, win%`.
- **`OpponentData` C:H** = `mon, present, faced, beaten, winrate, attendance`; **`Lead Combo Reporting` F:J** =
  `a, b, led, won, pct`. Both find their first data row automatically (header rows are fine).
- **`GBG Data` / `MBM Data`**: no ranges were given; I assumed the column order of the Game by Game /
  Match by Match tabs, starting in column A, first data row found automatically.
- **`Move Data TABLE` (G:M)**: layout unknown, so it is matched loosely (a cell equal to the lookup name
  selects the mon, a cell equal to one of its moves is paired with the first number to its right on the
  same row). Moves/counts stacked vertically in different rows would show as "(not found)".
- Percent cells: a displayed `52%` is accepted for 52.38 (it is a rounded display value); 0-1 vs 0-100 is
  tried both ways for percentage columns only.
- Text compares ignore case by default (the sheet writes `ots`/`OTS` in different places); untick the
  option to make it strict.
