# @focus-sash/pasrs

Port of the _PALKIA Academy Showdown Reporting Spreadsheet V7.0_ by Joshua Bauer (`src/lib/`, see [Credits](#credits)).

- `src/lib/` is copied **verbatim** — calculation logic and `// QUIRK` lines (deliberate copies of sheet
  bugs) are unchanged, so the classic PASRS report stays at parity with the sheet. It is excluded from
  ESLint/Prettier on purpose. Known issues are listed in `NOTES.md`.
- The app uses `parseReplay` (pure) for ingestion and the stats functions only for the "classic PASRS
  report". New cross-source analytics live in the API and do not inherit the quirks.
- `src/testing/` holds the test helpers (`fakeReplay`, fixture loading). Drop the dashboard's
  `pasrs-fixtures.zip` into `fixtures/` to enable the snapshot and golden suites.

## Credits

PASRS, the PALKIA Academy Showdown Reporting Spreadsheet, was created by **Joshua Bauer**
([Bauerdad](https://x.com/BauerdadVGC)). What this package calculates, and how, is his work; Focus Sash only ported it
to TypeScript. He gives the spreadsheet away for free and lets everyone do what they want with their copy. Get the
original, and support him, here:

- [The release of PASRS 7.0](https://devoncorppress.squarespace.com/resources/the-release-of-pasrs-7-0), the version ported;
- [how PASRS works and its history](https://devoncorppress.squarespace.com/resources/pasrs-5).

This is an independent port: he did not make it and does not maintain it, so its bugs are ours. The repository's MIT
license does not cover `src/lib/`.
