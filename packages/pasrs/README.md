# @focus-sash/pasrs

Port of the _PALKIA Academy Showdown Reporting Spreadsheet V7.0_ (`src/lib/`).

- `src/lib/` is copied **verbatim** — calculation logic and `// QUIRK` lines (deliberate copies of sheet
  bugs) are unchanged, so the classic PASRS report stays at parity with the sheet. It is excluded from
  ESLint/Prettier on purpose. Known issues are listed in `NOTES.md`.
- The app uses `parseReplay` (pure) for ingestion and the stats functions only for the "classic PASRS
  report". New cross-source analytics live in the API and do not inherit the quirks.
- `src/testing/` holds the test helpers (`fakeReplay`, fixture loading). Drop the dashboard's
  `pasrs-fixtures.zip` into `fixtures/` to enable the snapshot and golden suites.
